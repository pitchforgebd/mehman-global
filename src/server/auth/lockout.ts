import "server-only";

import { db } from "@/server/db";

/**
 * Account lockout — docs/07 section 2.
 *
 * Separate from the rate limiter because the two defend different things. The
 * IP limit stops one machine trying twenty thousand passwords; the lockout stops
 * a botnet trying twenty passwords each against one account, which no per-IP
 * limit can see.
 *
 * Doubling rather than fixed, so a mistyped password costs fifteen minutes and a
 * sustained attack costs a day. Capped, because a permanent lock is a denial of
 * service an attacker can trigger against the owner's own account on purpose.
 */
const THRESHOLD = 5;
const BASE_LOCK_MS = 15 * 60 * 1000;
const MAX_LOCK_MS = 24 * 60 * 60 * 1000;

/**
 * How long a lock lasts after `failures` consecutive failures.
 *
 * Zero below the threshold. Then 15 minutes, and double for each further run of
 * five, to the 24-hour ceiling.
 */
export function lockDurationMs(failures: number): number {
  if (failures < THRESHOLD) return 0;
  const doublings = Math.floor(failures / THRESHOLD) - 1;
  // 2 ** doublings overflows into Infinity long before it matters; Math.min
  // handles that, but the exponent is clamped so the arithmetic stays finite.
  const factor = 2 ** Math.min(doublings, 20);
  return Math.min(BASE_LOCK_MS * factor, MAX_LOCK_MS);
}

export type LockState = { readonly locked: boolean; readonly until: Date | null };

export function lockStateOf(
  user: { failedLoginCount: number; lockedUntil: Date | null },
  now: Date = new Date(),
): LockState {
  if (!user.lockedUntil || user.lockedUntil <= now) return { locked: false, until: null };
  return { locked: true, until: user.lockedUntil };
}

/**
 * Record a failed attempt and lock the account if it has earned one.
 *
 * The increment is done in the database rather than read-modify-written here,
 * so two simultaneous attempts cannot both read 4 and both write 5.
 */
export async function registerFailure(userId: string, now: Date = new Date()): Promise<LockState> {
  const updated = await db.user.update({
    where: { id: userId },
    data: { failedLoginCount: { increment: 1 } },
    select: { failedLoginCount: true, lockedUntil: true },
  });

  const duration = lockDurationMs(updated.failedLoginCount);
  if (duration === 0) return lockStateOf(updated, now);

  const until = new Date(now.getTime() + duration);
  // Only ever extended. A concurrent attempt that lands a moment later must not
  // shorten a lock that is already longer.
  if (updated.lockedUntil && updated.lockedUntil > until) {
    return { locked: true, until: updated.lockedUntil };
  }

  await db.user.update({ where: { id: userId }, data: { lockedUntil: until } });
  return { locked: true, until };
}

/** A successful login clears the counter and the lock. */
export async function clearFailures(userId: string, now: Date = new Date()): Promise<void> {
  await db.user.update({
    where: { id: userId },
    data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: now },
  });
}
