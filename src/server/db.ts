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
 * **Nothing happens when this module is imported** (D-090). The client is
 * built on first use, because `src/content/index.ts` can reach this file even
 * when `CONTENT_SOURCE=fixtures` — which is the state of the Netlify preview
 * and the static export, where `DB_HOST` is deliberately unset and there is no
 * database to connect to. Connecting at import time would fail those builds
 * with a database error on a deploy that has no database on purpose.
 *
 * The connection settings are optional in `env` for that same reason (D-082).
 * **This file is where they stop being optional**: anything that reaches `db`
 * is about to talk to MySQL, so a missing variable is named here rather than
 * becoming `undefined` inside the driver and surfacing as a connection error
 * that says nothing useful.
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

function create(): PrismaClient {
  const adapter = new PrismaMariaDb({
    host: required("DB_HOST", env.DB_HOST),
    port: env.DB_PORT,
    user: required("DB_USER", env.DB_USER),
    password: required("DB_PASSWORD", env.DB_PASSWORD),
    database: required("DB_NAME", env.DB_NAME),
    connectionLimit: env.DB_CONNECTION_LIMIT,
  });

  return new PrismaClient({ adapter });
}

/**
 * One client per process, and one across hot reloads in dev.
 *
 * Both memos are needed and neither is optional. The module-level one is what
 * makes the client a singleton at all: `create()` opens a pool of
 * DB_CONNECTION_LIMIT connections, so building the client twice doubles the
 * pool, and building it on every property access exhausts MySQL — which is
 * exactly what happened on the first `next build` against the database, with
 * seven build workers each leaking a pool per query. The globalThis one
 * survives the module reload that `next dev` does on every edit, which the
 * module-level `let` does not.
 */
const globalForDb = globalThis as unknown as { __db?: PrismaClient };
let client: PrismaClient | undefined;

/**
 * A proxy so `db.page.findMany()` still reads like a client while the real one
 * is built on the first property access. An exported getter would not do:
 * every call site would have to become `db().page`, and a lazy client is an
 * implementation detail of this file, not of the twenty that use it.
 */
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, property, receiver) {
    client ??= globalForDb.__db ?? create();
    if (env.NODE_ENV !== "production") globalForDb.__db = client;
    return Reflect.get(client, property, receiver) as unknown;
  },
});
