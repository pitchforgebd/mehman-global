import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";

import { db } from "@/server/db";
import { env } from "@/env";
import { randomToken, sha256Hex } from "@/server/security/hashing";

/**
 * Sessions — docs/07 section 3.
 *
 * An opaque random token in a cookie, and only its sha256 in the database, so a
 * database dump cannot be replayed as a login. Nothing about the user is in the
 * cookie: no id, no role, no signature to verify. A JWT would put the role in
 * the browser and make "revoke this session" mean "wait for it to expire",
 * which is the opposite of what docs/07 section 3 asks for — a session dies on
 * a password change, a role change, a 2FA reset or a suspension.
 */

/**
 * `__Host-` prefix, or not, depending on the scheme — and that is decided from
 * `APP_URL` at build time, not from a request header.
 *
 * `__Host-` is the strongest cookie prefix there is: a browser only accepts it
 * over HTTPS, with `Path=/` and no `Domain`, which rules out a subdomain
 * setting a cookie for the parent. But it also means the cookie is **not sent
 * at all** over plain HTTP — and the entire Playwright suite, plus `pnpm dev`,
 * runs on `http://127.0.0.1`.
 *
 * So the name follows the scheme. It is read from `APP_URL` rather than from
 * `x-forwarded-proto` on purpose: a request header can be set by whoever is
 * asking, and letting one downgrade the cookie would hand an attacker the
 * downgrade for free. `APP_URL` is configuration, fixed when the app is built.
 */
const SECURE = env.APP_URL.startsWith("https://");

export const SESSION_COOKIE = SECURE ? "__Host-sid" : "sid";

/** docs/07 section 3. Phase 9's Security settings make these editable. */
const TIMEOUTS = {
  normal: { idleMs: 2 * 60 * 60 * 1000, absoluteMs: 12 * 60 * 60 * 1000 },
  remember: { idleMs: 3 * 24 * 60 * 60 * 1000, absoluteMs: 14 * 24 * 60 * 60 * 1000 },
} as const;

/**
 * How stale `lastSeenAt` is allowed to get before it is written.
 *
 * The idle timeout slides, which naively means a write on every request — one
 * UPDATE per page view, per asset, per action. Five minutes of slack makes it
 * one write per five minutes per session, and costs nothing: a session that has
 * been idle for 1 h 57 m is treated the same either way.
 */
const LAST_SEEN_SLACK_MS = 5 * 60 * 1000;

export type SessionUser = {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly status: "ACTIVE" | "SUSPENDED" | "INVITED";
  readonly totpEnabled: boolean;
  readonly passwordChangedAt: Date;
  readonly createdAt: Date;
  readonly role: { readonly id: string; readonly name: string; readonly permissions: unknown };
};

export type ActiveSession = {
  readonly id: string;
  readonly twoFactorOk: boolean;
  readonly expiresAt: Date;
  readonly user: SessionUser;
};

/**
 * Start a session and set the cookie.
 *
 * A new token every time, so there is no fixation: a token an attacker planted
 * before the login is not the token that exists after it.
 */
export async function createSession(
  userId: string,
  options: { remember?: boolean; ipHash?: string | null; userAgent?: string | null } = {},
): Promise<{ token: string; expiresAt: Date }> {
  const limits = options.remember ? TIMEOUTS.remember : TIMEOUTS.normal;
  const token = randomToken();
  const expiresAt = new Date(Date.now() + limits.absoluteMs);

  const userAgent = options.userAgent?.slice(0, 255) ?? null;
  const ipHash = options.ipHash ?? null;

  await db.session.create({
    data: {
      tokenHash: sha256Hex(token),
      userId,
      expiresAt,
      ipHash,
      // The column is VarChar(255); a crafted client can send far more.
      userAgent,
    },
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: SECURE,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return { token, expiresAt };
}

/**
 * The session this request carries, or null.
 *
 * Both timeouts are enforced here rather than left to the cookie's own expiry,
 * because a cookie expiry is a request from the server that the browser is free
 * to ignore — and a stolen token is presented without a browser at all.
 */
export async function readSession(): Promise<ActiveSession | null> {
  // This value belongs to a request, and the driver has to be told as much.
  // `cookies()` below already makes the route dynamic, but the MariaDB pool
  // calls `Date.now()` in its own connection-health check, and Cache
  // Components rejects a clock read in anything it is still prerendering:
  //
  //   Route "/admin": Next.js encountered the unstable value `Date.now()`
  //     at _validateConnectionHealth (mariadb/lib/pool.js)
  //
  // Found by the end-to-end suite, not by the build. `connection()` is the
  // documented way to say "from here on this is request time", the same fix as
  // D-091 and for the same reason.
  await connection();

  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = await db.session.findUnique({
    where: { tokenHash: sha256Hex(token) },
    select: {
      id: true,
      expiresAt: true,
      lastSeenAt: true,
      twoFactorOk: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          status: true,
          totpEnabled: true,
          passwordChangedAt: true,
          createdAt: true,
          role: { select: { id: true, name: true, permissions: true } },
        },
      },
    },
  });
  if (!row) return null;

  const now = new Date();

  // Absolute expiry.
  if (row.expiresAt <= now) {
    await db.session.delete({ where: { id: row.id } }).catch(() => undefined);
    return null;
  }

  // Idle expiry. Which limit applies is recovered from the session's own
  // length, so a "remember me" session keeps its longer idle window without a
  // second column saying so.
  const lifetimeMs = row.expiresAt.getTime() - row.createdAt.getTime();
  const limits =
    lifetimeMs > TIMEOUTS.normal.absoluteMs + 60_000 ? TIMEOUTS.remember : TIMEOUTS.normal;
  if (now.getTime() - row.lastSeenAt.getTime() > limits.idleMs) {
    await db.session.delete({ where: { id: row.id } }).catch(() => undefined);
    return null;
  }

  // A password change invalidates every session issued before it (docs/07
  // section 3). Checked here rather than by deleting rows on change, so it also
  // catches a session created by a worker that had not seen the change yet.
  if (row.user.passwordChangedAt > row.createdAt) {
    await db.session.delete({ where: { id: row.id } }).catch(() => undefined);
    return null;
  }

  if (row.user.status !== "ACTIVE") return null;

  if (now.getTime() - row.lastSeenAt.getTime() > LAST_SEEN_SLACK_MS) {
    await db.session
      .update({ where: { id: row.id }, data: { lastSeenAt: now } })
      .catch(() => undefined);
  }

  return {
    id: row.id,
    twoFactorOk: row.twoFactorOk,
    expiresAt: row.expiresAt,
    user: row.user,
  };
}

/** Mark the second factor satisfied for this session. */
export async function markTwoFactorOk(sessionId: string): Promise<void> {
  await db.session.update({ where: { id: sessionId }, data: { twoFactorOk: true } });
}

/** Sign out: delete the row, then clear the cookie. */
export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (token) {
    await db.session.deleteMany({ where: { tokenHash: sha256Hex(token) } });
  }
  store.delete(SESSION_COOKIE);
}

/**
 * Revoke a user's sessions — all of them, or all but one.
 *
 * `exceptId` is what "sign out everywhere else" needs; without it this is what
 * a password reset, a role change and a suspension all call.
 */
export async function revokeSessions(userId: string, exceptId?: string): Promise<number> {
  const { count } = await db.session.deleteMany({
    where: { userId, ...(exceptId ? { id: { not: exceptId } } : {}) },
  });
  return count;
}

export async function revokeSessionById(userId: string, sessionId: string): Promise<boolean> {
  const { count } = await db.session.deleteMany({ where: { id: sessionId, userId } });
  return count > 0;
}
