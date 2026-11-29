import "server-only";

import { db } from "@/server/db";
import { hashIp } from "@/server/security/hashing";

/**
 * Fixed-window rate limiting in MySQL — docs/07 section 6.
 *
 * In MySQL and not in memory, because Passenger may run several workers and a
 * per-process counter would multiply every limit by the number of them. That is
 * the same reason the content version exists (D-005); here it matters more,
 * since the thing being counted is login attempts.
 *
 * **Fixed window, not sliding.** A sliding window needs a row per attempt and a
 * periodic sweep; a fixed window needs one row per key, which on a shared host
 * is the difference that decides it. The cost is that an attacker can get
 * `limit * 2` attempts by straddling a boundary — acceptable for 20 logins per
 * fifteen minutes, and the account lockout in `lockout.ts` is what actually
 * stops a targeted attack.
 */
export type RateLimitRule = { readonly limit: number; readonly windowSeconds: number };

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/**
 * Every limit in the application, in one table — docs/07 section 6.
 *
 * A caller names a rule; it cannot invent a limit at the call site. That is
 * what makes the policy reviewable in one place instead of being spread across
 * the actions that happen to remember it.
 */
export const RATE_LIMITS = {
  "login:ip": { limit: 20, windowSeconds: 15 * MINUTE },
  "reset:ip": { limit: 5, windowSeconds: HOUR },
  "reset:email": { limit: 3, windowSeconds: HOUR },
  "form:contact:ip": { limit: 5, windowSeconds: 10 * MINUTE },
  "form:consultation:ip": { limit: 5, windowSeconds: 10 * MINUTE },
  "form:job_order:ip": { limit: 3, windowSeconds: 10 * MINUTE },
  "form:candidate:ip": { limit: 3, windowSeconds: 10 * MINUTE },
  "upload:user": { limit: 60, windowSeconds: 10 * MINUTE },
  "api:files:user": { limit: 120, windowSeconds: 10 * MINUTE },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitName = keyof typeof RATE_LIMITS;

export type RateLimitResult = {
  readonly allowed: boolean;
  readonly remaining: number;
  /** Seconds until the window resets — the value for a `Retry-After` header. */
  readonly retryAfter: number;
};

/**
 * The start of the window `now` falls in.
 *
 * Truncated to the window length, so every process agrees on where the window
 * begins without having to compare timestamps: two workers hashing the same key
 * in the same minute compute the same boundary, and the counter is shared.
 */
export function windowStartFor(now: Date, windowSeconds: number): Date {
  const windowMs = windowSeconds * 1000;
  return new Date(Math.floor(now.getTime() / windowMs) * windowMs);
}

/** The storage key: the rule name plus a hashed subject, never a raw IP. */
export function rateLimitKey(name: RateLimitName, subject: string, isIp: boolean): string {
  return `${name}:${isIp ? hashIp(subject) : subject}`;
}

/**
 * Count one attempt and say whether it is allowed.
 *
 * One statement does the counting. `INSERT … ON DUPLICATE KEY UPDATE` is atomic
 * in InnoDB, so two workers cannot both read 19 and both write 20 — which a
 * read-then-write would allow, and which on a login limit is the whole point of
 * having one.
 *
 * `LAST_INSERT_ID(expr)` is how the new count comes back: it sets the
 * connection's value and returns it, so the count is read without a second
 * round trip that could see a third worker's increment. It is per connection,
 * which is why both statements go through `$transaction` — Prisma runs an array
 * of raw statements on one connection.
 */
export async function consume(
  name: RateLimitName,
  subject: string,
  options: { isIp?: boolean; now?: Date } = {},
): Promise<RateLimitResult> {
  const rule = RATE_LIMITS[name];
  const now = options.now ?? new Date();
  const key = rateLimitKey(name, subject, options.isIp ?? false);
  const windowStart = windowStartFor(now, rule.windowSeconds);

  const [, counted] = await db.$transaction([
    // The column is `key`, which is a reserved word in MySQL, so it is quoted.
    // `\`` is a backtick inside a template literal — this is still a tagged
    // template with bound parameters, not string concatenation.
    db.$executeRaw`
      INSERT INTO rate_limits (\`key\`, count, windowStart)
      VALUES (${key}, LAST_INSERT_ID(1), ${windowStart})
      ON DUPLICATE KEY UPDATE
        count = LAST_INSERT_ID(IF(windowStart = ${windowStart}, count + 1, 1)),
        windowStart = ${windowStart}
    `,
    db.$queryRaw<{ used: bigint | number }[]>`SELECT LAST_INSERT_ID() AS used`,
  ]);

  const used = Number(counted[0]?.used ?? rule.limit + 1);
  const elapsed = Math.floor((now.getTime() - windowStart.getTime()) / 1000);

  return {
    allowed: used <= rule.limit,
    remaining: Math.max(0, rule.limit - used),
    retryAfter: Math.max(1, rule.windowSeconds - elapsed),
  };
}

/** Forget a subject's attempts — used after a successful login. */
export async function forget(
  name: RateLimitName,
  subject: string,
  options: { isIp?: boolean } = {},
): Promise<void> {
  await db.rateLimit.deleteMany({
    where: { key: rateLimitKey(name, subject, options.isIp ?? false) },
  });
}

/**
 * Drop windows that have already closed — docs/07 section 6, run by the daily
 * cron in Phase 9. Without it the table grows by one row per distinct IP for
 * ever, and on a shared host that is the kind of thing that is noticed by the
 * host rather than by us.
 */
export async function pruneExpired(now: Date = new Date()): Promise<number> {
  const longest = Math.max(...Object.values(RATE_LIMITS).map((rule) => rule.windowSeconds));
  const cutoff = new Date(now.getTime() - longest * 1000);
  const { count } = await db.rateLimit.deleteMany({ where: { windowStart: { lt: cutoff } } });
  return count;
}
