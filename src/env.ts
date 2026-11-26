/**
 * Environment validation — docs/01 section 7.
 *
 * Parsed once at module load. A missing or malformed variable crashes the
 * process at boot with a message naming every offending variable, which is what
 * docs/13 section 10 tells you to read when Passenger returns 503.
 *
 * **Two profiles** (D-082). `full` is the default and the production target: a
 * complete environment, every variable required, exactly as before. `preview`
 * is the public site on fixtures with no database and no secrets behind it —
 * the Netlify deploy — and there the backend group is not required at all.
 *
 * The default is the strict one on purpose. A profile that has to be asked for
 * cannot be reached by forgetting to set something, which is the whole point of
 * this file.
 */
import { z } from "zod";

const base64Key32 = z.string().refine((v) => {
  try {
    return Buffer.from(v, "base64").length === 32;
  } catch {
    return false;
  }
}, "must be a base64-encoded 32-byte key (generate: openssl rand -base64 32)");

/**
 * Variables the backend needs and the public site does not. They are optional
 * in the schema and required by the refinement below, so that `preview` can
 * skip them while `full` still names each missing one in the boot error.
 */
const BACKEND_KEYS = [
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

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

    /**
     * `full` (default) is production: everything required. `preview` is the
     * public site on fixtures — no database, no secrets (D-082).
     */
    DEPLOY_PROFILE: z.enum(["full", "preview"]).default("full"),

    /** Canonical origin, no trailing slash. Used for canonicals, OG urls, CSRF origin checks. */
    APP_URL: z.url().refine((v) => !v.endsWith("/"), "must not end with a trailing slash"),

    /** Prisma CLI (migrate/generate/seed) reads this; the runtime uses the DB_* fields below. */
    DATABASE_URL: z.string().min(1).optional(),

    /** Runtime adapter config — docs/05 section 1. */
    DB_HOST: z.string().min(1).optional(),
    DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
    DB_USER: z.string().min(1).optional(),
    DB_PASSWORD: z.string().optional(),
    DB_NAME: z.string().min(1).optional(),
    /**
     * CLAUDE.md non-negotiable 3: shared hosts cap connections per user, and
     * Passenger may run several worker processes. Hard ceiling of 5 per process.
     */
    DB_CONNECTION_LIMIT: z.coerce.number().int().min(1).max(5).default(5),

    /** docs/01 section 3 — fixtures through Phase 3, database from Phase 4. */
    CONTENT_SOURCE: z.enum(["fixtures", "database"]).default("fixtures"),

    /** Absolute path outside the app root so uploads survive deploys (docs/11 section 1). */
    STORAGE_DIR: z.string().min(1).optional(),

    /** docs/07 section 9 — AES-256-GCM at rest for SMTP password, Turnstile secret, TOTP secrets. */
    APP_ENCRYPTION_KEY: base64Key32.optional(),
    /** HMAC for signed values: math captcha, form time-traps, preview tokens. */
    SESSION_SECRET: base64Key32.optional(),
    /** Shared secret for /api/cron/* (docs/13 section 7). */
    CRON_SECRET: z.string().min(16).optional(),
    /** Salt for sha256(ip) — raw IPs are never stored (docs/07 section 6). */
    IP_HASH_SALT: z.string().min(16).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.DEPLOY_PROFILE === "preview") {
      // A preview with no database cannot read from one.
      if (value.CONTENT_SOURCE !== "fixtures") {
        ctx.addIssue({
          code: "custom",
          path: ["CONTENT_SOURCE"],
          message: 'must be "fixtures" when DEPLOY_PROFILE=preview — a preview has no database',
        });
      }
      return;
    }

    for (const key of BACKEND_KEYS) {
      if (value[key] === undefined) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: "is required (set DEPLOY_PROFILE=preview for a frontend-only deploy)",
        });
      }
    }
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
