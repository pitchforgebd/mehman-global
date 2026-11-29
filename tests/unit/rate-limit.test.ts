import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The arithmetic behind rate limiting and lockout — docs/07 sections 2 and 6.
 *
 * The counting itself is one `INSERT … ON DUPLICATE KEY UPDATE` and is covered
 * by the end-to-end lockout test against a real server. It is not unit-tested,
 * deliberately: doing so would make `pnpm test` require a running MySQL, which
 * changes what the quality gate means for every phase after this one. What is
 * tested here is everything that can be wrong without a database — the window
 * boundaries, the key shape, and how long a lock lasts.
 */
let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
  vi.resetModules();
});

afterAll(() => {
  process.env = previousEnv;
  vi.resetModules();
});

const rateLimit = () => import("@/server/security/rate-limit");
const lockout = () => import("@/server/auth/lockout");

describe("windowStartFor", () => {
  it("truncates to the window, so every worker agrees where it begins", async () => {
    const { windowStartFor } = await rateLimit();

    // Two moments 40 seconds apart inside the same 15-minute window must land
    // on the same boundary, or two Passenger workers keep separate counters and
    // every limit is silently multiplied by the number of them.
    const a = windowStartFor(new Date("2026-11-30T10:07:20Z"), 900);
    const b = windowStartFor(new Date("2026-11-30T10:08:00Z"), 900);

    expect(a.toISOString()).toBe("2026-11-30T10:00:00.000Z");
    expect(b.toISOString()).toBe(a.toISOString());
  });

  it("moves on at the boundary", async () => {
    const { windowStartFor } = await rateLimit();

    expect(windowStartFor(new Date("2026-11-30T10:14:59Z"), 900).toISOString()).toBe(
      "2026-11-30T10:00:00.000Z",
    );
    expect(windowStartFor(new Date("2026-11-30T10:15:00Z"), 900).toISOString()).toBe(
      "2026-11-30T10:15:00.000Z",
    );
  });
});

describe("rateLimitKey", () => {
  it("hashes an IP and leaves a user id alone", async () => {
    const { rateLimitKey } = await rateLimit();

    const forIp = rateLimitKey("login:ip", "203.0.113.7", true);
    expect(forIp.startsWith("login:ip:")).toBe(true);
    // The address itself must not be in the key: a rate-limit table is a list
    // of who visited, which docs/07 section 10 says it must not be.
    expect(forIp).not.toContain("203.0.113.7");
    expect(forIp).toMatch(/^login:ip:[0-9a-f]{64}$/);

    expect(rateLimitKey("upload:user", "usr_123", false)).toBe("upload:user:usr_123");
  });

  it("fits the column", async () => {
    const { rateLimitKey, RATE_LIMITS } = await rateLimit();

    // `key` is VarChar(191) and is the primary key. The longest rule name plus
    // a 64-character digest has to fit, or a limit silently stops applying.
    const longest = Object.keys(RATE_LIMITS).reduce((a, b) => (a.length > b.length ? a : b));
    expect(rateLimitKey(longest as never, "203.0.113.7", true).length).toBeLessThanOrEqual(191);
  });
});

describe("RATE_LIMITS", () => {
  it("matches the table in docs/07 section 6", async () => {
    const { RATE_LIMITS } = await rateLimit();

    expect(RATE_LIMITS["login:ip"]).toEqual({ limit: 20, windowSeconds: 900 });
    expect(RATE_LIMITS["reset:ip"]).toEqual({ limit: 5, windowSeconds: 3600 });
    expect(RATE_LIMITS["reset:email"]).toEqual({ limit: 3, windowSeconds: 3600 });
    expect(RATE_LIMITS["form:contact:ip"]).toEqual({ limit: 5, windowSeconds: 600 });
    expect(RATE_LIMITS["form:job_order:ip"]).toEqual({ limit: 3, windowSeconds: 600 });
    expect(RATE_LIMITS["upload:user"]).toEqual({ limit: 60, windowSeconds: 600 });
    expect(RATE_LIMITS["api:files:user"]).toEqual({ limit: 120, windowSeconds: 600 });
  });
});

describe("lockDurationMs", () => {
  it("does not lock below the threshold", async () => {
    const { lockDurationMs } = await lockout();

    for (const failures of [0, 1, 2, 3, 4]) expect(lockDurationMs(failures)).toBe(0);
  });

  it("locks for fifteen minutes at five failures, then doubles", async () => {
    const { lockDurationMs } = await lockout();

    expect(lockDurationMs(5)).toBe(15 * 60 * 1000);
    expect(lockDurationMs(9)).toBe(15 * 60 * 1000);
    expect(lockDurationMs(10)).toBe(30 * 60 * 1000);
    expect(lockDurationMs(15)).toBe(60 * 60 * 1000);
    expect(lockDurationMs(20)).toBe(2 * 60 * 60 * 1000);
  });

  it("stops at twenty-four hours", async () => {
    const { lockDurationMs } = await lockout();

    // A lock that grows without limit is a denial of service someone can aim at
    // the owner's own account on purpose.
    expect(lockDurationMs(1_000)).toBe(24 * 60 * 60 * 1000);
    expect(lockDurationMs(1_000_000)).toBe(24 * 60 * 60 * 1000);
    expect(Number.isFinite(lockDurationMs(Number.MAX_SAFE_INTEGER))).toBe(true);
  });
});

describe("lockStateOf", () => {
  it("is unlocked with no lock, and unlocked once it has passed", async () => {
    const { lockStateOf } = await lockout();

    const now = new Date("2026-11-30T10:00:00Z");
    expect(lockStateOf({ failedLoginCount: 7, lockedUntil: null }, now).locked).toBe(false);
    expect(
      lockStateOf({ failedLoginCount: 7, lockedUntil: new Date("2026-11-30T09:59:59Z") }, now)
        .locked,
    ).toBe(false);
    expect(
      lockStateOf({ failedLoginCount: 7, lockedUntil: new Date("2026-11-30T10:00:01Z") }, now)
        .locked,
    ).toBe(true);
  });
});
