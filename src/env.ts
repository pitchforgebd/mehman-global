/**
 * Environment validation — docs/01 section 7.
 *
 * Parsed once at module load. A missing or malformed variable crashes the
 * process at boot with a message naming every offending variable, which is what
 * docs/13 section 10 tells you to read when Passenger returns 503.
 */
import { z } from "zod";

const base64Key32 = z.string().refine((v) => {
  try {
    return Buffer.from(v, "base64").length === 32;
  } catch {
    return false;
  }
}, "must be a base64-encoded 32-byte key (generate: openssl rand -base64 32)");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  /** Canonical origin, no trailing slash. Used for canonicals, OG urls, CSRF origin checks. */
  APP_URL: z.url().refine((v) => !v.endsWith("/"), "must not end with a trailing slash"),

  /** Prisma CLI (migrate/generate/seed) reads this; the runtime uses the DB_* fields below. */
  DATABASE_URL: z.string().min(1),

  /** Runtime adapter config — docs/05 section 1. */
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string(),
  DB_NAME: z.string().min(1),
  /**
   * CLAUDE.md non-negotiable 3: shared hosts cap connections per user, and
   * Passenger may run several worker processes. Hard ceiling of 5 per process.
   */
  DB_CONNECTION_LIMIT: z.coerce.number().int().min(1).max(5).default(5),

  /** docs/01 section 3 — fixtures through Phase 3, database from Phase 4. */
  CONTENT_SOURCE: z.enum(["fixtures", "database"]).default("fixtures"),

  /** Absolute path outside the app root so uploads survive deploys (docs/11 section 1). */
  STORAGE_DIR: z.string().min(1),

  /** docs/07 section 9 — AES-256-GCM at rest for SMTP password, Turnstile secret, TOTP secrets. */
  APP_ENCRYPTION_KEY: base64Key32,
  /** HMAC for signed values: math captcha, form time-traps, preview tokens. */
  SESSION_SECRET: base64Key32,
  /** Shared secret for /api/cron/* (docs/13 section 7). */
  CRON_SECRET: z.string().min(16),
  /** Salt for sha256(ip) — raw IPs are never stored (docs/07 section 6). */
  IP_HASH_SALT: z.string().min(16),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const lines = parsed.error.issues.map((issue) => {
      const name = issue.path.join(".") || "(root)";
      return `  - ${name}: ${issue.message}`;
    });
    throw new Error(
      [
        "",
        "Invalid environment configuration. The application cannot start.",
        ...lines,
        "",
        "Copy .env.example to .env and fill in the missing values.",
        "On cPanel these live in Setup Node.js App -> Environment variables.",
        "",
      ].join("\n"),
    );
  }

  return parsed.data;
}

export const env: Env = loadEnv();
