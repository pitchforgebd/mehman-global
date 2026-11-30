import "server-only";

import { db } from "@/server/db";
import { randomToken, sha256Hex } from "@/server/security/hashing";

/**
 * Reset and invite tokens — docs/07 section 2.
 *
 * Same mechanics for both, different lifetimes: 32 random bytes, only the
 * sha256 stored, single use. A token in a database is a password that has been
 * written down, so what is stored must not be usable.
 *
 * Issuing a new token for an address **invalidates the ones already out**.
 * Without that, "I never got the email, send it again" leaves two live links,
 * and the first one keeps working for its full window from whoever intercepted
 * the first message.
 */
export const RESET_TTL_MINUTES = 30;
export const INVITE_TTL_HOURS = 72;

export type TokenType = "PASSWORD_RESET" | "INVITE";

export async function issueToken(
  type: TokenType,
  input: { email: string; userId?: string | null; roleId?: string | null; now?: Date },
): Promise<{ token: string; expiresAt: Date }> {
  const now = input.now ?? new Date();
  const ttlMs =
    type === "PASSWORD_RESET" ? RESET_TTL_MINUTES * 60 * 1000 : INVITE_TTL_HOURS * 60 * 60 * 1000;

  const email = input.email.toLowerCase();

  // Everything still outstanding for this address and type stops working now.
  await db.authToken.deleteMany({ where: { type, email, usedAt: null } });

  const token = randomToken();
  const expiresAt = new Date(now.getTime() + ttlMs);

  await db.authToken.create({
    data: {
      type,
      tokenHash: sha256Hex(token),
      email,
      userId: input.userId ?? null,
      roleId: input.roleId ?? null,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

/**
 * Look at a token without spending it.
 *
 * Needed because a reset is validated before it is consumed. The first version
 * consumed first, and the end-to-end test caught what that means: typing a
 * password the policy refuses burnt the link, and the person had to go back and
 * ask for another email to try again. The token is the right to set a password,
 * not the right to one attempt at guessing the rules.
 */
export async function peekToken(type: TokenType, raw: string): Promise<ConsumedToken | null> {
  const row = await db.authToken.findUnique({
    where: { tokenHash: sha256Hex(raw) },
    select: {
      id: true,
      type: true,
      email: true,
      userId: true,
      roleId: true,
      expiresAt: true,
      usedAt: true,
    },
  });
  if (!row || row.type !== type || row.usedAt || row.expiresAt <= new Date()) return null;
  return { id: row.id, email: row.email, userId: row.userId, roleId: row.roleId };
}

export type ConsumedToken = {
  readonly id: string;
  readonly email: string;
  readonly userId: string | null;
  readonly roleId: string | null;
};

/**
 * Spend a token, or get null.
 *
 * The update is conditional on `usedAt` still being null and is what makes the
 * single use real: two requests arriving with the same token have one of them
 * match zero rows. Checking and then updating would let both through, which on
 * a reset link means two people setting the password.
 */
export async function consumeToken(type: TokenType, raw: string): Promise<ConsumedToken | null> {
  const now = new Date();
  const tokenHash = sha256Hex(raw);

  const row = await db.authToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      type: true,
      email: true,
      userId: true,
      roleId: true,
      expiresAt: true,
      usedAt: true,
    },
  });
  if (!row || row.type !== type || row.usedAt || row.expiresAt <= now) return null;

  const { count } = await db.authToken.updateMany({
    where: { id: row.id, usedAt: null },
    data: { usedAt: now },
  });
  if (count === 0) return null;

  return { id: row.id, email: row.email, userId: row.userId, roleId: row.roleId };
}

/** Dropped by the daily cron in Phase 9 — docs/07 section 10. */
export async function pruneTokens(now: Date = new Date()): Promise<number> {
  const { count } = await db.authToken.deleteMany({
    where: { OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }] },
  });
  return count;
}
