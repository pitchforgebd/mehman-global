import "server-only";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";

import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/env";

/**
 * Prisma 7 with the MariaDB driver adapter — docs/05 section 1.
 *
 * The adapter keeps the client Rust-free: no query-engine binary ships to the
 * host, which is what makes docs/02 section 6 ("zero native runtime deps")
 * achievable on cPanel. The adapter also owns the connection pool, so
 * DB_CONNECTION_LIMIT is enforced per Passenger worker process.
 *
 * The connection settings are optional in `env` so that a frontend-only
 * preview can boot without a database (D-082). **This file is where they stop
 * being optional**: anything that imports it is about to talk to MySQL, so a
 * missing variable is named here rather than becoming `undefined` inside the
 * driver and surfacing as a connection error that says nothing useful.
 */
function required<T>(name: string, value: T | undefined): T {
  if (value === undefined) {
    throw new Error(
      `${name} is required to reach the database. ` +
        "It is unset because DEPLOY_PROFILE=preview, which serves fixtures and has no database.",
    );
  }
  return value;
}

const adapter = new PrismaMariaDb({
  host: required("DB_HOST", env.DB_HOST),
  port: env.DB_PORT,
  user: required("DB_USER", env.DB_USER),
  password: required("DB_PASSWORD", env.DB_PASSWORD),
  database: required("DB_NAME", env.DB_NAME),
  connectionLimit: env.DB_CONNECTION_LIMIT,
});

const globalForDb = globalThis as unknown as { __db?: PrismaClient };

export const db: PrismaClient = globalForDb.__db ?? new PrismaClient({ adapter });

// Keep one client across hot reloads in dev; never memoise in production,
// where each Passenger worker is a fresh process.
if (env.NODE_ENV !== "production") {
  globalForDb.__db = db;
}
