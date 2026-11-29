/**
 * A complete, valid environment — the one `src/env.ts` accepts.
 *
 * Shared because `env.ts` parses at module load and throws when anything is
 * missing, so every test that imports a server module needs the whole set, not
 * the two variables that module happens to read. Two copies of this list would
 * drift the moment a variable is added, and the symptom would be an unrelated
 * suite failing with env.ts's start-up error.
 */
const VALID_BASE64_32 = Buffer.alloc(32, 7).toString("base64");

export function validEnv(): Record<string, string> {
  return {
    NODE_ENV: "test",
    APP_URL: "https://example.com",
    DATABASE_URL: "mysql://u:p@127.0.0.1:3306/db",
    DB_HOST: "127.0.0.1",
    DB_PORT: "3306",
    DB_USER: "u",
    DB_PASSWORD: "p",
    DB_NAME: "db",
    DB_CONNECTION_LIMIT: "5",
    CONTENT_SOURCE: "fixtures",
    STORAGE_DIR: "./storage",
    APP_ENCRYPTION_KEY: VALID_BASE64_32,
    SESSION_SECRET: VALID_BASE64_32,
    CRON_SECRET: "x".repeat(32),
    IP_HASH_SALT: "y".repeat(32),
  };
}
