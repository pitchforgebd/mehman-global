import "server-only";

import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { promisify } from "node:util";

/**
 * `promisify` resolves to scrypt's three-argument overload, which drops the
 * options object — and the options are where the cost parameters live, so the
 * shape is written out rather than inferred.
 */
const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: ScryptOptions,
) => Promise<Buffer>;

/**
 * Password hashing and policy — docs/07 section 2, docs/02 line 38.
 *
 * `node:crypto` scrypt, because argon2 and bcrypt are native modules and
 * CLAUDE.md non-negotiable 3 bans those: the host has no build toolchain, and a
 * binary compiled here would be the wrong one there.
 *
 * Parameters `N=32768, r=8, p=3` cost about 32 MiB and 100-200 ms per hash.
 * `N=2^17` is the usual OWASP figure and needs 128 MiB, which a shared host
 * will not give a Passenger worker. The rate limiter is what keeps the cost
 * from becoming a denial-of-service vector, which is why it exists.
 *
 * Stored as `scrypt$N$r$p$<salt b64>$<hash b64>` so the parameters travel with
 * the hash: verification uses the parameters the hash was made with, and
 * `needsRehash` can say when a login should quietly upgrade it.
 */
type ScryptParams = { N: number; r: number; p: number };

const PARAMS: ScryptParams = { N: 32768, r: 8, p: 3 };
const KEY_BYTES = 64;
const SALT_BYTES = 16;

/**
 * Node's default `maxmem` is 32 MiB and the check is `128 * N * r < maxmem`,
 * which these parameters hit exactly — so without this the hash throws
 * `memory limit exceeded` rather than being merely slow.
 */
const MAXMEM = 64 * 1024 * 1024;

async function derive(password: string, salt: Buffer, params: ScryptParams): Promise<Buffer> {
  return await scryptAsync(password.normalize("NFKC"), salt, KEY_BYTES, {
    N: params.N,
    r: params.r,
    p: params.p,
    maxmem: MAXMEM,
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await derive(password, salt, PARAMS);
  return [
    "scrypt",
    PARAMS.N,
    PARAMS.r,
    PARAMS.p,
    salt.toString("base64"),
    hash.toString("base64"),
  ].join("$");
}

type Parsed = { params: ScryptParams; salt: Buffer; hash: Buffer };

function parse(stored: string): Parsed | null {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return null;

  const [, nRaw, rRaw, pRaw, saltB64, hashB64] = parts as [
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  const N = Number(nRaw);
  const r = Number(rRaw);
  const p = Number(pRaw);
  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p)) return null;
  // A hash claiming parameters larger than this build will spend memory on is
  // refused rather than attempted: an attacker who can write to the users table
  // could otherwise turn one login into a 2 GiB allocation.
  if (128 * N * r >= MAXMEM) return null;

  return {
    params: { N, r, p },
    salt: Buffer.from(saltB64, "base64"),
    hash: Buffer.from(hashB64, "base64"),
  };
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parse(stored);
  if (!parsed) return false;

  const candidate = await derive(password, parsed.salt, parsed.params);
  if (candidate.length !== parsed.hash.length) return false;
  return timingSafeEqual(candidate, parsed.hash);
}

/** True when the stored hash was made with parameters this build has moved on from. */
export function needsRehash(stored: string): boolean {
  const parsed = parse(stored);
  if (!parsed) return true;
  return (
    parsed.params.N !== PARAMS.N || parsed.params.r !== PARAMS.r || parsed.params.p !== PARAMS.p
  );
}

/**
 * A hash to compare against when the email does not exist — docs/07 section 2.
 *
 * Every login failure has to cost the same, or the response time answers the
 * question "is this address registered?", which is half of a credential-stuffing
 * run. Built once per process, lazily, so importing this module costs nothing.
 */
let dummyHash: string | undefined;

export async function verifyAgainstDummy(password: string): Promise<void> {
  dummyHash ??= await hashPassword(randomBytes(24).toString("base64url"));
  await verifyPassword(password, dummyHash);
}

/* ── policy ─────────────────────────────────────────────────────────────── */

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

/**
 * The common-password list, and why it is ten entries rather than ten thousand.
 *
 * docs/07 section 2 asks for the top-10k list and a twelve-character minimum.
 * Both were implemented, and then the list was measured against the minimum:
 * of the 10,001 entries in SecLists' `10k-most-common.txt`, **ten** are twelve
 * characters or longer. Every other entry is already refused for being too
 * short, so bundling 73 KB of data buys ten strings.
 *
 * Those ten are here instead. If the minimum is ever lowered, the full list has
 * to come back — the check, not the data, is what this records.
 */
const COMMON_LONG_PASSWORDS = new Set([
  "masterbating",
  "unbelievable",
  "businessbabe",
  "contortionist",
  "masterbaiting",
  "masturbation",
  "pornographic",
  "scandinavian",
  "films+pic+galeries",
  "motherfucker",
]);

/** A run of one character, or a straight run up or down the same sequence. */
function isRepetitiveOrSequential(password: string): boolean {
  const lower = password.toLowerCase();
  if (new Set(lower).size === 1) return true;

  const SEQUENCES = ["abcdefghijklmnopqrstuvwxyz", "0123456789", "qwertyuiopasdfghjklzxcvbnm"];
  for (const sequence of SEQUENCES) {
    const reversed = [...sequence].reverse().join("");
    if (sequence.includes(lower) || reversed.includes(lower)) return true;
  }
  return false;
}

/**
 * Returns the reason a password is unacceptable, or null when it is fine.
 *
 * No composition rules — no "one capital, one symbol" — which is NIST 800-63B's
 * position and docs/07's: they push people towards `Password1!` and towards
 * writing it down. Length, a blocklist and "not derived from your own email"
 * are what is left, and they are the three that matter.
 */
export function passwordProblem(password: string, email?: string): string | null {
  if (password.length < PASSWORD_MIN) {
    return `Use at least ${PASSWORD_MIN} characters. A few unrelated words is the easiest way to get there.`;
  }
  if (password.length > PASSWORD_MAX) {
    return `Use at most ${PASSWORD_MAX} characters.`;
  }

  const lower = password.toLowerCase();
  if (COMMON_LONG_PASSWORDS.has(lower)) {
    return "This password appears in published lists of common passwords. Choose another.";
  }
  if (isRepetitiveOrSequential(password)) {
    return "This is a single repeated character or a straight run of keys. Choose something less guessable.";
  }

  const localPart = email?.split("@")[0]?.toLowerCase();
  if (localPart && localPart.length >= 3 && lower.includes(localPart)) {
    return "Do not use your email address inside your password.";
  }

  return null;
}
