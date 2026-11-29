import { describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * docs/13 section 10 leans on env.ts failing loudly: when Passenger returns 503
 * the first thing you read is the stderr log, and it must name the variable
 * that is missing. These tests pin that contract.
 */

/** env.ts parses at module load, so each case needs a fresh module registry. */
async function loadEnv(overrides: Record<string, string | undefined>) {
  const previous = process.env;
  const next: Record<string, string> = { ...validEnv() };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  process.env = next as NodeJS.ProcessEnv;
  vi.resetModules();
  try {
    return (await import("@/env")) as { env: Record<string, unknown> };
  } finally {
    process.env = previous;
  }
}

describe("env", () => {
  it("accepts a complete, valid environment", async () => {
    const { env } = await loadEnv({});
    expect(env.APP_URL).toBe("https://example.com");
    expect(env.DB_CONNECTION_LIMIT).toBe(5);
    expect(env.CONTENT_SOURCE).toBe("fixtures");
  });

  it("names the missing variable in the error", async () => {
    await expect(loadEnv({ APP_ENCRYPTION_KEY: undefined })).rejects.toThrow(/APP_ENCRYPTION_KEY/);
  });

  it("rejects a trailing slash on APP_URL so canonical URLs never double up", async () => {
    await expect(loadEnv({ APP_URL: "https://example.com/" })).rejects.toThrow(/trailing slash/);
  });

  it("rejects an encryption key that is not 32 bytes", async () => {
    await expect(loadEnv({ APP_ENCRYPTION_KEY: "dG9vLXNob3J0" })).rejects.toThrow(/32-byte/);
  });

  it("enforces the shared-hosting connection ceiling of 5", async () => {
    await expect(loadEnv({ DB_CONNECTION_LIMIT: "25" })).rejects.toThrow(/DB_CONNECTION_LIMIT/);
  });
});

/**
 * The preview profile is what the Netlify deploy runs (D-082). The risk it
 * carries is that it reaches production by accident, so the tests that matter
 * are the ones about which way it fails.
 */
describe("the preview deploy profile", () => {
  const backendKeys = [
    "DATABASE_URL",
    "DB_HOST",
    "DB_USER",
    "DB_PASSWORD",
    "DB_NAME",
    "STORAGE_DIR",
    "APP_ENCRYPTION_KEY",
    "SESSION_SECRET",
    "CRON_SECRET",
    "IP_HASH_SALT",
  ] as const;

  const withoutBackend = () =>
    Object.fromEntries(backendKeys.map((key) => [key, undefined])) as Record<string, undefined>;

  it("boots with nothing but APP_URL — no database, no secrets", async () => {
    const { env } = await loadEnv({ ...withoutBackend(), DEPLOY_PROFILE: "preview" });
    expect(env.DEPLOY_PROFILE).toBe("preview");
    expect(env.CONTENT_SOURCE).toBe("fixtures");
    expect(env.DB_HOST).toBeUndefined();
  });

  it("is never the default: the same environment without it fails", async () => {
    await expect(loadEnv(withoutBackend())).rejects.toThrow(/DATABASE_URL/);
  });

  it("still names every missing variable on the full profile", async () => {
    // docs/13 section 11 leans on this: one boot error listing everything that
    // is missing, not one variable per attempt.
    const message = await loadEnv(withoutBackend()).then(
      () => "",
      (error: unknown) => (error instanceof Error ? error.message : ""),
    );
    for (const key of backendKeys) {
      expect(message, `${key} is not named in the boot error`).toContain(key);
    }
  });

  it("refuses to serve the database source without a database", async () => {
    await expect(
      loadEnv({ ...withoutBackend(), DEPLOY_PROFILE: "preview", CONTENT_SOURCE: "database" }),
    ).rejects.toThrow(/CONTENT_SOURCE/);
  });

  it("still rejects a bad APP_URL — the one thing a preview does need", async () => {
    await expect(
      loadEnv({ ...withoutBackend(), DEPLOY_PROFILE: "preview", APP_URL: "https://example.com/" }),
    ).rejects.toThrow(/trailing slash/);
  });
});
