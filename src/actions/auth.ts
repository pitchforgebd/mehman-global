"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { env } from "@/env";
import { fail, ok, type Result } from "@/lib/result";
import { safeNextPath } from "@/lib/url";
import { db } from "@/server/db";
import { clearFailures, lockStateOf, registerFailure } from "@/server/auth/lockout";
import {
  createSession,
  destroySession,
  markTwoFactorOk,
  revokeSessions,
  type ActiveSession,
} from "@/server/auth/session";
import { getSession } from "@/server/auth/guards";
import {
  hashPassword,
  needsRehash,
  passwordProblem,
  verifyAgainstDummy,
  verifyPassword,
} from "@/server/auth/password";
import {
  INVITE_TTL_HOURS,
  RESET_TTL_MINUTES,
  consumeToken,
  issueToken,
  peekToken,
} from "@/server/auth/tokens";
import {
  consumeRecoveryCode,
  disableTotp,
  enableTotp,
  newRecoveryCodes,
  totpSecretFor,
  verifyTotp,
} from "@/server/auth/totp";
import { inviteEmail, passwordResetEmail } from "@/server/mail/templates/auth";
import { sendMail } from "@/server/mail/transport";
import { consume, forget } from "@/server/security/rate-limit";
import { clientIp, clientIpHash, clientUserAgent } from "@/server/security/request";
import { recordAudit } from "@/server/services/audit";

/**
 * The authentication actions — docs/07 section 2.
 *
 * These are **not** wrapped in `createAction()`, and that is deliberate rather
 * than an omission. `createAction` starts by asking who you are; these are the
 * actions you call precisely because nobody knows yet. They also need two
 * things it does not provide: a constant-time failure path, and rate limiting
 * before validation. Each one therefore does its own parse, its own limit and
 * its own audit — the four steps are visible in every function below.
 *
 * Every failure message is the same string. "No account with that email" turns
 * the login form into an address oracle, which is half of a credential-stuffing
 * run (docs/07 section 2).
 */
const SAME_FOR_EVERY_FAILURE = "Invalid email or password.";

const loginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().email().max(191),
  password: z.string().min(1).max(128),
  remember: z.boolean().default(false),
  next: z.string().max(512).optional(),
});

export type LoginData = {
  redirectTo: string;
  needsTwoFactor: boolean;
  mustChangePassword: boolean;
};

export async function login(input: unknown): Promise<Result<LoginData>> {
  const parsed = loginSchema.safeParse(input);
  // No field errors: the form is three fields and the message is the same for
  // every failure anyway. It is audited, though — this was the one failure path
  // that left no trace, and a sign-in that fails for a reason nobody can see
  // afterwards is the hardest kind to diagnose.
  if (!parsed.success) {
    await recordAudit({
      action: "auth.login_invalid",
      summary: parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.code}`)
        .join("; "),
    });
    return fail(SAME_FOR_EVERY_FAILURE);
  }
  const { email, password, remember, next } = parsed.data;

  const ip = (await clientIp()) ?? "unknown";
  const limit = await consume("login:ip", ip, { isIp: true });
  if (!limit.allowed) {
    await recordAudit({ action: "auth.login_rate_limited", summary: email });
    return fail(
      `Too many attempts from this network. Try again in ${Math.ceil(limit.retryAfter / 60)} minutes.`,
    );
  }

  const user = await db.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      status: true,
      passwordHash: true,
      totpEnabled: true,
      failedLoginCount: true,
      lockedUntil: true,
      passwordChangedAt: true,
      createdAt: true,
    },
  });

  if (!user) {
    // The same work as a real comparison, so the response time does not say
    // whether the address exists.
    await verifyAgainstDummy(password);
    await recordAudit({ action: "auth.login_failed", summary: `unknown: ${email}` });
    return fail(SAME_FOR_EVERY_FAILURE);
  }

  const lock = lockStateOf(user);
  if (lock.locked) {
    await recordAudit({ actorId: user.id, action: "auth.login_locked", summary: email });
    const minutes = Math.max(1, Math.ceil((lock.until!.getTime() - Date.now()) / 60_000));
    return fail(`This account is locked for another ${minutes} minutes.`);
  }

  const correct = await verifyPassword(password, user.passwordHash);
  if (!correct) {
    const state = await registerFailure(user.id);
    await recordAudit({ actorId: user.id, action: "auth.login_failed", summary: email });
    if (state.locked) {
      return fail("Too many failed attempts. This account is locked for 15 minutes.");
    }
    return fail(SAME_FOR_EVERY_FAILURE);
  }

  // A suspended account is told apart from a wrong password only after the
  // password was right, so the status is not an oracle either.
  if (user.status === "SUSPENDED") {
    await recordAudit({ actorId: user.id, action: "auth.login_suspended", summary: email });
    return fail("This account has been suspended. Ask an administrator.");
  }

  // The parameters moved on since this hash was made, and we have the plaintext
  // exactly once (docs/02 line 38).
  if (needsRehash(user.passwordHash)) {
    const upgraded = await hashPassword(password);
    // `passwordChangedAt` is deliberately not touched: this is the same
    // password, and moving it would invalidate every other session and would
    // also break the first-login check below.
    await db.user.update({ where: { id: user.id }, data: { passwordHash: upgraded } });
  }

  await clearFailures(user.id);
  await forget("login:ip", ip, { isIp: true });

  await createSession(user.id, {
    remember,
    ipHash: await clientIpHash(),
    userAgent: await clientUserAgent(),
  });
  await recordAudit({ actorId: user.id, action: "auth.login", summary: email });

  // Equal timestamps mean the password has never been changed since the account
  // was created, which is true of exactly one account: the one the seed made
  // and printed a password for (docs/13 line 74).
  const mustChangePassword = user.passwordChangedAt.getTime() === user.createdAt.getTime();

  const target = safeNextPath(next) ?? "/admin";
  return ok({
    redirectTo: mustChangePassword ? "/admin/password" : target,
    needsTwoFactor: user.totpEnabled,
    mustChangePassword,
  });
}

export async function logout(): Promise<Result<null>> {
  const session = await getSession();
  await destroySession();
  if (session) {
    await recordAudit({ actorId: session.user.id, action: "auth.logout" });
  }
  return ok(null);
}

/* ── password reset ─────────────────────────────────────────────────────── */

const requestResetSchema = z.strictObject({
  email: z.string().trim().toLowerCase().email().max(191),
});

/**
 * Always answers the same thing — docs/07 section 2.
 *
 * "If the account exists, we've sent an email" is not politeness. A form that
 * says "no such account" is an address checker that needs no login, and this
 * one is reachable by anybody.
 */
const RESET_ANSWER = "If that account exists, a reset link is on its way.";

export async function requestPasswordReset(input: unknown): Promise<Result<string>> {
  const parsed = requestResetSchema.safeParse(input);
  if (!parsed.success) return ok(RESET_ANSWER);
  const { email } = parsed.data;

  const ip = (await clientIp()) ?? "unknown";
  const byIp = await consume("reset:ip", ip, { isIp: true });
  const byEmail = await consume("reset:email", email);
  if (!byIp.allowed || !byEmail.allowed) {
    // Still the same answer: a different one here would say "this address has
    // asked recently", which is the thing being protected.
    await recordAudit({ action: "auth.reset_rate_limited", summary: email });
    return ok(RESET_ANSWER);
  }

  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true } });
  if (!user) {
    await recordAudit({ action: "auth.reset_requested_unknown", summary: email });
    return ok(RESET_ANSWER);
  }

  const { token } = await issueToken("PASSWORD_RESET", { email, userId: user.id });
  await sendMail(
    passwordResetEmail({
      to: email,
      name: user.name,
      url: `${env.APP_URL}/admin/reset-password/${token}`,
      minutes: RESET_TTL_MINUTES,
    }),
  );
  await recordAudit({ actorId: user.id, action: "auth.reset_requested", summary: email });

  return ok(RESET_ANSWER);
}

const resetSchema = z.strictObject({
  token: z.string().min(10).max(128),
  password: z.string().min(1).max(128),
});

export async function resetPassword(input: unknown): Promise<Result<null>> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return fail("That reset link is not valid. Ask for a new one.");

  // Looked at, not spent. A password the policy refuses must leave the link
  // usable, or one typo costs the person another email.
  const pending = await peekToken("PASSWORD_RESET", parsed.data.token);
  if (!pending?.userId) {
    return fail("That reset link has expired or has already been used. Ask for a new one.");
  }

  const user = await db.user.findUnique({
    where: { id: pending.userId },
    select: { id: true, email: true },
  });
  if (!user) return fail("That reset link is no longer valid.");

  const problem = passwordProblem(parsed.data.password, user.email);
  if (problem) return fail(problem, { password: [problem] });

  // Spent only now that there is a password to set. Still atomic, so two
  // requests racing with the same link have one of them lose.
  const spent = await consumeToken("PASSWORD_RESET", parsed.data.token);
  if (!spent) {
    return fail("That reset link has expired or has already been used. Ask for a new one.");
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(parsed.data.password),
      passwordChangedAt: new Date(),
      failedLoginCount: 0,
      lockedUntil: null,
    },
  });

  // Every session, including the one the person asking is using. Somebody who
  // has just had to reset a password may be resetting it because somebody else
  // is signed in as them (docs/07 section 2).
  await revokeSessions(user.id);
  await recordAudit({ actorId: user.id, action: "auth.password_reset", summary: user.email });

  return ok(null);
}

/* ── invites ────────────────────────────────────────────────────────────── */

const acceptInviteSchema = z.strictObject({
  token: z.string().min(10).max(128),
  name: z.string().trim().min(2).max(120),
  password: z.string().min(1).max(128),
});

export async function acceptInvite(input: unknown): Promise<Result<null>> {
  const parsed = acceptInviteSchema.safeParse(input);
  if (!parsed.success) return fail("That invitation is not valid. Ask for a new one.");

  // Same order as the reset: check everything first, spend the token last.
  const pending = await peekToken("INVITE", parsed.data.token);
  if (!pending) return fail("That invitation has expired or has already been used.");

  const problem =
    passwordProblem(parsed.data.password, pending.email) ??
    passwordProblem(parsed.data.password, parsed.data.name);
  if (problem) return fail(problem, { password: [problem] });

  const spent = await consumeToken("INVITE", parsed.data.token);
  if (!spent) return fail("That invitation has expired or has already been used.");

  const now = new Date();
  const passwordHash = await hashPassword(parsed.data.password);

  if (spent.userId) {
    // An invited row already exists (Phase 6 creates it as INVITED).
    await db.user.update({
      where: { id: spent.userId },
      data: { name: parsed.data.name, passwordHash, passwordChangedAt: now, status: "ACTIVE" },
    });
    await recordAudit({
      actorId: spent.userId,
      action: "auth.invite_accepted",
      summary: spent.email,
    });
    return ok(null);
  }

  if (!spent.roleId) return fail("That invitation is incomplete. Ask for a new one.");

  const created = await db.user.create({
    data: {
      email: spent.email,
      name: parsed.data.name,
      passwordHash,
      passwordChangedAt: now,
      roleId: spent.roleId,
      status: "ACTIVE",
    },
    select: { id: true },
  });
  await recordAudit({ actorId: created.id, action: "auth.invite_accepted", summary: spent.email });

  return ok(null);
}

/** Only used by Phase 6's users screen; the mechanics belong here. */
export async function sendInvite(input: {
  email: string;
  name: string;
  roleId: string;
  roleName: string;
  invitedBy: string;
}): Promise<Result<null>> {
  const { token } = await issueToken("INVITE", { email: input.email, roleId: input.roleId });
  const outcome = await sendMail(
    inviteEmail({
      to: input.email,
      name: input.name,
      invitedBy: input.invitedBy,
      roleName: input.roleName,
      url: `${env.APP_URL}/admin/accept-invite/${token}`,
      hours: INVITE_TTL_HOURS,
    }),
  );
  return outcome.sent
    ? ok(null)
    : fail("The invitation could not be emailed. Check SMTP settings.");
}

/**
 * Whether this sign-in still owes its second factor. Such a session may do one
 * thing, enter the code: with the password alone it could otherwise switch the
 * second factor off, or replace it with its own (D-176).
 */
function awaitsCode(session: ActiveSession): boolean {
  return session.user.totpEnabled && !session.twoFactorOk;
}

/* ── changing your own password ─────────────────────────────────────────── */

const changePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1).max(128),
  password: z.string().min(1).max(128),
});

export async function changeOwnPassword(input: unknown): Promise<Result<null>> {
  const session = await getSession();
  if (!session || awaitsCode(session)) return fail("Your session has ended. Sign in again.");

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return fail("Please check the highlighted fields.");

  const row = await db.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true, email: true },
  });
  if (!row) return fail("Your session has ended. Sign in again.");

  if (!(await verifyPassword(parsed.data.currentPassword, row.passwordHash))) {
    return fail("That is not your current password.", {
      currentPassword: ["That is not your current password."],
    });
  }

  const problem = passwordProblem(parsed.data.password, row.email);
  if (problem) return fail(problem, { password: [problem] });

  if (await verifyPassword(parsed.data.password, row.passwordHash)) {
    const message = "That is the password you already have.";
    return fail(message, { password: [message] });
  }

  await db.user.update({
    where: { id: session.user.id },
    data: {
      passwordHash: await hashPassword(parsed.data.password),
      passwordChangedAt: new Date(),
    },
  });

  // Every other session, and then a fresh one here — the password change
  // invalidates this session too (see `readSession`), so without a new one the
  // person is signed out by their own successful change.
  await revokeSessions(session.user.id);
  await createSession(session.user.id, {
    ipHash: await clientIpHash(),
    userAgent: await clientUserAgent(),
  });
  await recordAudit({
    actorId: session.user.id,
    action: "auth.password_changed",
    summary: row.email,
  });

  return ok(null);
}

/* ── form actions ───────────────────────────────────────────────────────── */

/**
 * The shape `useActionState` carries back to each form.
 *
 * The forms post to these wrappers with a real `<form action={…}>` rather than
 * collecting values in JavaScript and calling the action above. That is not
 * only tidiness: the first version lost whatever had been typed before React
 * hydrated. On an iPhone 13 profile the end-to-end suite filled the email,
 * filled the password and submitted an **empty** email, every time, because
 * hydration landed in between and reset the uncontrolled input. A real phone on
 * a slow connection does the same thing to a real person.
 *
 * Posting the form element means the browser owns the values, so nothing can be
 * lost to a race — and the form works with no JavaScript at all, which is the
 * standard the public pages are already held to.
 */
export type FormState = {
  readonly error?: string;
  readonly fieldErrors?: Record<string, string[]>;
  /** A message to show in place of the form, e.g. after a reset request. */
  readonly notice?: string;
  /** Echoed back so a failed submit does not clear the field. */
  readonly email?: string;
} | null;

function stateFrom(result: Result<unknown>, email?: string): FormState {
  if (result.ok) return null;
  return {
    error: result.error,
    ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    ...(email ? { email } : {}),
  };
}

/**
 * One field of a submitted form, as text.
 *
 * `FormData.get` returns `string | File | null`, so `String(…)` on it turns a
 * `File` into "[object Object]" — which a crafted POST can send for any field,
 * and which would then be hashed, stored or compared as that literal string.
 * Anything that is not text is treated as absent.
 */
function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

export async function loginFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email");
  const result = await login({
    email,
    password: text(form, "password"),
    remember: form.get("remember") === "on",
    ...(text(form, "next") ? { next: text(form, "next") } : {}),
  });

  if (!result.ok) return stateFrom(result, email);
  redirect(result.data.needsTwoFactor ? "/admin/login/2fa" : result.data.redirectTo);
}

export async function requestResetFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await requestPasswordReset({ email: text(form, "email") });
  return result.ok ? { notice: result.data } : stateFrom(result);
}

export async function setPasswordFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const token = text(form, "token");
  const password = text(form, "password");
  const mode = text(form, "mode") || "reset";

  const result =
    mode === "invite"
      ? await acceptInvite({ token, password, name: text(form, "name") })
      : await resetPassword({ token, password });

  if (!result.ok) return stateFrom(result);
  return {
    notice:
      mode === "invite"
        ? "Your account is ready. Sign in with your new password."
        : "Your password has been changed. Every device that was signed in has been signed out.",
  };
}

export async function changePasswordFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await changeOwnPassword({
    currentPassword: text(form, "currentPassword"),
    password: text(form, "password"),
  });

  if (!result.ok) return stateFrom(result);
  redirect(text(form, "redirectTo") || "/admin");
}

/* ── the second factor ──────────────────────────────────────────────────── */

const twoFactorSchema = z.strictObject({
  code: z.string().trim().min(6).max(20),
});

/**
 * Complete the second step of a sign-in.
 *
 * The session already exists — it is what remembers who is being asked — and
 * `twoFactorOk` is what the guards check. Rate-limited on the same per-IP
 * window as the password step, because a six-digit code is guessable in a
 * million tries and this is the only thing standing between an attacker who has
 * the password and the dashboard.
 */
export async function verifySecondFactor(input: unknown): Promise<Result<{ redirectTo: string }>> {
  const session = await getSession();
  if (!session) return fail("Your session has ended. Sign in again.");
  if (session.twoFactorOk) return ok({ redirectTo: "/admin" });

  const parsed = twoFactorSchema.safeParse(input);
  if (!parsed.success) return fail("Enter the six-digit code from your authenticator.");

  const ip = (await clientIp()) ?? "unknown";
  const limit = await consume("login:ip", ip, { isIp: true });
  if (!limit.allowed) {
    await recordAudit({ actorId: session.user.id, action: "auth.2fa_rate_limited" });
    return fail(
      `Too many attempts from this network. Try again in ${Math.ceil(limit.retryAfter / 60)} minutes.`,
    );
  }

  const code = parsed.data.code;
  const secret = await totpSecretFor(session.user.id);

  // A six-digit string is a TOTP code; anything else is tried as a recovery
  // code. Both end in the same message, so neither says which it was.
  const accepted = /^\d{6}$/.test(code.replace(/\s+/g, ""))
    ? secret !== null && (await verifyTotp(secret, code))
    : await consumeRecoveryCode(session.user.id, code);

  if (!accepted) {
    const state = await registerFailure(session.user.id);
    await recordAudit({ actorId: session.user.id, action: "auth.2fa_failed" });
    if (state.locked) {
      await destroySession();
      return fail("Too many failed attempts. This account is locked for 15 minutes.");
    }
    return fail("That code is not right. Check your authenticator and try again.");
  }

  await markTwoFactorOk(session.id);
  await clearFailures(session.user.id);
  await recordAudit({ actorId: session.user.id, action: "auth.2fa_passed" });

  const mustChange = session.user.passwordChangedAt.getTime() === session.user.createdAt.getTime();
  return ok({ redirectTo: mustChange ? "/admin/password" : "/admin" });
}

export async function twoFactorFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await verifySecondFactor({ code: text(form, "code") });
  if (!result.ok) return stateFrom(result);
  redirect(result.data.redirectTo);
}

/* ── setting up the second factor ───────────────────────────────────────── */

const enableSchema = z.strictObject({
  secret: z.string().min(16).max(128),
  code: z.string().trim().min(6).max(10),
});

/**
 * Turn 2FA on for your own account.
 *
 * The code is checked against the secret **before** it is stored, so an account
 * cannot end up with a second factor nobody can produce — which would lock the
 * owner out with no way back except a database edit.
 *
 * The recovery codes are returned once, in the clear, and stored hashed.
 */
export async function enableOwnTotp(input: unknown): Promise<Result<{ recoveryCodes: string[] }>> {
  const session = await getSession();
  if (!session || awaitsCode(session)) return fail("Your session has ended. Sign in again.");

  const parsed = enableSchema.safeParse(input);
  if (!parsed.success) return fail("Enter the six-digit code from your authenticator.");

  if (!(await verifyTotp(parsed.data.secret, parsed.data.code))) {
    const message = "That code is not right. Check the clock on your phone and try again.";
    return fail(message, { code: [message] });
  }

  const { codes, hashes } = await newRecoveryCodes();
  await enableTotp(session.user.id, parsed.data.secret, hashes);
  await markTwoFactorOk(session.id);
  await recordAudit({ actorId: session.user.id, action: "auth.2fa_enabled" });

  return ok({ recoveryCodes: codes });
}

const disableSchema = z.strictObject({ password: z.string().min(1).max(128) });

/** Turn it off, which needs the password — a borrowed session must not. */
export async function disableOwnTotp(input: unknown): Promise<Result<null>> {
  const session = await getSession();
  if (!session || awaitsCode(session)) return fail("Your session has ended. Sign in again.");

  const parsed = disableSchema.safeParse(input);
  if (!parsed.success) return fail("Enter your password.");

  const row = await db.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true },
  });
  if (!row || !(await verifyPassword(parsed.data.password, row.passwordHash))) {
    const message = "That is not your password.";
    return fail(message, { password: [message] });
  }

  await disableTotp(session.user.id);
  await recordAudit({ actorId: session.user.id, action: "auth.2fa_disabled" });
  return ok(null);
}
