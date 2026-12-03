import "server-only";

import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

import { env } from "@/env";

/**
 * The time-trap and the math captcha, as one signed token — docs/10 section
 * 3 b and c.
 *
 * One value rather than two, because both checks start from the same fact: a
 * human reads the page for at least a few seconds before answering a simple
 * sum, and a bot that scripts the submission does neither. The token carries
 * the render timestamp and the expected answer, HMAC-signed with
 * `SESSION_SECRET` so neither can be forged from the browser; the form only
 * ever sees the question text and echoes the token back untouched.
 *
 * Issued by a Server Action called on mount (`issueFormTokenAction`), not
 * read from the server-rendered page itself — reading the clock inside a
 * page's own render has broken static prerendering twice already in this
 * project (a page's `generateMetadata`, and `readOptions()`'s schedule
 * bucket), and a public form page is exactly the kind of route that must
 * stay prerenderable.
 */
export type FormToken = { readonly token: string; readonly question: string };

const MIN_AGE_MS = 3_000;
const MAX_AGE_MS = 2 * 60 * 60 * 1000;

function secret(): string {
  if (!env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET is required to issue or verify a form token.");
  }
  return env.SESSION_SECRET;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function signaturesMatch(expected: string, given: string): boolean {
  if (expected.length !== given.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(given));
}

/**
 * Cloudflare's siteverify endpoint — the Turnstile branch D-112 reserved.
 *
 * `token` is what the client posts back in the *same* `captchaAnswer` field
 * every form already carries (`src/forms/schemas.ts`'s `antiSpam.captchaAnswer`):
 * D-112 is explicit that turning this provider on must not re-architect the
 * six form actions, so the field is repurposed rather than added to.
 */
async function verifyTurnstileToken(token: string, secret: string): Promise<boolean> {
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
    });
    if (!response.ok) return false;
    const data = (await response.json()) as { success?: boolean };
    return data.success === true;
  } catch (error) {
    console.error("[anti-spam] Turnstile verification failed", error);
    return false;
  }
}

/**
 * The one spam check every public form calls, provider-aware — docs/10
 * section 3, D-112. `formToken` is still checked unconditionally: the
 * time-trap it carries catches a scripted instant submit whichever captcha
 * provider is active, and only the second half (the typed/returned answer)
 * branches on the setting.
 */
export async function verifySpamCheck(
  formToken: string,
  captchaAnswer: string,
  provider: "builtin" | "turnstile",
  turnstileSecret: string | undefined,
  now: Date = new Date(),
): Promise<boolean> {
  if (provider === "turnstile" && turnstileSecret) {
    return verifyTurnstileToken(captchaAnswer, turnstileSecret);
  }
  return verifyFormToken(formToken, captchaAnswer, now);
}

export function issueFormToken(): FormToken {
  const issuedAtMs = Date.now();
  const a = randomInt(2, 10);
  const b = randomInt(2, 10);
  const payload = `${issuedAtMs}:${a + b}`;
  return { token: `${payload}:${sign(payload)}`, question: `${a} + ${b}` };
}

function parseFormToken(token: string): { issuedAtMs: number; answer: number } | null {
  const parts = token.split(":");
  if (parts.length !== 3) return null;
  const [issuedAtPart, answerPart, signaturePart] = parts as [string, string, string];

  if (!signaturesMatch(sign(`${issuedAtPart}:${answerPart}`), signaturePart)) return null;

  const issuedAtMs = Number(issuedAtPart);
  const answer = Number(answerPart);
  if (!Number.isFinite(issuedAtMs) || !Number.isFinite(answer)) return null;
  return { issuedAtMs, answer };
}

/**
 * Both checks at once: the token must be an untampered one this server
 * issued, old enough to rule out a scripted instant submit, young enough that
 * a stale token isn't being replayed, and the typed answer must match the sum
 * sealed inside it.
 */
export function verifyFormToken(
  token: string,
  typedAnswer: string,
  now: Date = new Date(),
): boolean {
  const parsed = parseFormToken(token);
  if (!parsed) return false;

  const age = now.getTime() - parsed.issuedAtMs;
  if (age < MIN_AGE_MS || age > MAX_AGE_MS) return false;

  return Number(typedAnswer.trim()) === parsed.answer;
}
