import "dotenv/config";

import mariadb from "mariadb";

import { createHash } from "node:crypto";

import { hashPassword } from "../../../src/server/auth/scrypt.js";

/**
 * Database access for the auth end-to-end tests.
 *
 * These tests need a database, and that is new: every Phase 3 spec ran against
 * whichever content source was configured and cared about neither. Phase 5's
 * subject *is* the database — a session is a row, a lockout is a column, a
 * reset token exists nowhere else — so `pnpm test:e2e` now needs MySQL running
 * even on `CONTENT_SOURCE=fixtures`. Said here rather than discovered later.
 *
 * **Raw SQL through the driver, not Prisma.** Playwright transpiles its support
 * files to CommonJS and the generated Prisma client is ESM only, so importing
 * it here fails with `Cannot use 'import.meta' outside a module`. Going
 * straight to the driver is also the better test: "the sessions table stores
 * only a hash of the token" is a claim about a column, and checking it through
 * the same mapping layer the application writes with would not prove it.
 *
 * Table names are the `@@map` ones (snake_case); column names are the Prisma
 * field names, because the schema maps tables and not fields.
 *
 * `sha256Hex` is written out here rather than imported from
 * `src/server/security/hashing.ts`, which carries the `server-only` guard and
 * throws outside a Next build. Independent is better anyway: a test that checks
 * "the stored value is sha256 of the cookie" should not borrow the answer from
 * the code it is checking. The password hash is imported, because reproducing
 * scrypt with the right parameters in a test would be a second implementation
 * of the thing most worth having only one of.
 */
function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
/**
 * The pool is lazy and self-healing, and that is not decoration.
 *
 * This module is a singleton **per worker process**, not per spec file:
 * Playwright schedules several spec files onto the same worker, each import
 * of `helpers/db.ts` in that process resolves to the one already loaded. Five
 * files now share it (auth, admin-shell, users, dashboard), each with its own
 * `afterAll(() => disconnect())` — and whichever of them finishes first in a
 * given worker calls `pool.end()` while a later file in the same worker still
 * needs it, which answered every subsequent query with
 * `SqlError: pool is closed`. The failures were fast (tens of milliseconds)
 * and changed which test they landed on between runs — the signature of a
 * closed resource, not a logic bug, and worth recording precisely because it
 * looked at first like test flakiness under load.
 *
 * A reference count across files that Playwright assigns unpredictably is not
 * knowable from inside the module, so the pool heals itself instead: a query
 * after `disconnect()` simply opens a new pool. Workers run one test at a
 * time, never two files from the same worker concurrently, so there is
 * nothing to race — only a sequence of "closed, then needed again", which
 * this makes harmless rather than fatal.
 */
let pool: ReturnType<typeof mariadb.createPool> | undefined;

function getPool(): ReturnType<typeof mariadb.createPool> {
  pool ??= mariadb.createPool({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "mehman_global",
    connectionLimit: 2,
  });
  return pool;
}

type Row = Record<string, unknown>;

async function query(sql: string, values: unknown[] = []): Promise<Row[]> {
  const rows: Row[] = await getPool().query(sql, values);
  return Array.isArray(rows) ? rows : [];
}

export async function disconnect(): Promise<void> {
  const current = pool;
  pool = undefined;
  await current?.end();
}

/**
 * The password every test account uses.
 *
 * Three unrelated words, so it passes the real policy rather than a relaxed
 * one: a test that signs in with `password123` exercises a code path the
 * application does not have.
 */
export const TEST_PASSWORD = "dhaka manifest tuesday";

export type TestUsers = {
  readonly super: string;
  readonly viewer: string;
  readonly locked: string;
  readonly firstRun: string;
};

/**
 * One set of accounts **per Playwright project**.
 *
 * Playwright runs the browser projects in parallel, so chromium and
 * mobile-webkit were signing in as the same account at the same moment. The
 * session count then read two, or four under `--repeat-each`, and the failure
 * looked like a double-submitted form — it took a POST counter in the test to
 * show one request and four rows, all within 92 ms, which is two browsers and
 * not one bug.
 *
 * Separate rows per project is the fix rather than serialising the projects:
 * the suite keeps its parallelism and each browser owns its own state.
 *
 * **Per spec file as well as per project**, which the shell and users specs
 * forced: two files in the same project run in two workers at once, so
 * `admin-shell.spec.ts` was resetting the accounts `users.spec.ts` was halfway
 * through using, and the failure read as a permission check that had stopped
 * working. `scopeFor(testInfo)` builds the scope; nothing should call
 * `resetTestUsers` with a hand-written string.
 */
export function testUsers(project: string): TestUsers {
  const suffix = project.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  return {
    super: `e2e-super-${suffix}@example.test`,
    viewer: `e2e-viewer-${suffix}@example.test`,
    locked: `e2e-locked-${suffix}@example.test`,
    firstRun: `e2e-firstrun-${suffix}@example.test`,
  };
}

/**
 * Put the test accounts into a known state.
 *
 * Every field a test can change is reset — the failure counter, the lock, the
 * password, the sessions — because a lockout test leaves an account locked and
 * the next run has to start where the first one did.
 */
/**
 * The accounts this spec file, in this browser project, owns alone.
 *
 * Pass `testInfo` and nothing else: a hand-written scope is how two files end
 * up sharing accounts again.
 */
export function scopeFor(testInfo: { project: { name: string }; file: string }): string {
  // Split on both separators rather than normalising with a regex: the path is
  // Windows-shaped here and POSIX-shaped in CI, and the escaping is the kind
  // of detail that silently yields one shared scope for every file.
  const file = testInfo.file.split(/[\\/]/).pop() ?? "spec";
  return `${testInfo.project.name}-${file.replace(".spec.ts", "")}`;
}

let cachedHash: string | undefined;

export async function resetTestUsers(project: string): Promise<TestUsers> {
  const users = testUsers(project);
  const roles = await query("SELECT id, name FROM roles WHERE name IN (?, ?)", [
    "Super Admin",
    "Viewer",
  ]);
  const roleId = (name: string): string => {
    const found = roles.find((row) => row.name === name);
    if (!found) throw new Error(`Role "${name}" is missing. Run \`pnpm db:seed\` first.`);
    return String(found.id);
  };

  // Memoised: scrypt at the real parameters costs ~150 ms, and this runs
  // before every test in the file, twice over for the two browser projects.
  cachedHash ??= await hashPassword(TEST_PASSWORD);
  const passwordHash = cachedHash;
  const created = "2026-01-01 00:00:00.000";
  const changed = "2026-06-01 00:00:00.000";

  const accounts = [
    { email: users.super, name: "E2E Super", role: "Super Admin", first: false },
    { email: users.viewer, name: "E2E Viewer", role: "Viewer", first: false },
    { email: users.locked, name: "E2E Locked", role: "Viewer", first: false },
    // Its two timestamps are equal, which is what the application reads as "the
    // password has never been changed since this account was made".
    { email: users.firstRun, name: "E2E First Run", role: "Viewer", first: true },
  ];

  for (const account of accounts) {
    const changedAt = account.first ? created : changed;
    await query(
      `INSERT INTO users
         (id, email, name, passwordHash, roleId, status, failedLoginCount, lockedUntil,
          createdAt, passwordChangedAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, 'ACTIVE', 0, NULL, ?, ?, NOW(3))
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         passwordHash = VALUES(passwordHash),
         roleId = VALUES(roleId),
         status = 'ACTIVE',
         failedLoginCount = 0,
         lockedUntil = NULL,
         totpEnabled = 0,
         totpSecretEnc = NULL,
         recoveryCodes = NULL,
         createdAt = VALUES(createdAt),
         passwordChangedAt = VALUES(passwordChangedAt)`,
      [
        // A hash of the whole address, not a prefix of it. The first version
        // took the first 24 hex characters — twelve bytes — and
        // "e2e-firstrun" is exactly twelve, so the chromium and mobile-webkit
        // first-run accounts collided on the primary key. The upsert then
        // updated the other project's row and the second account was never
        // created, so its sign-in failed with "unknown email".
        `e2e${sha256Hex(account.email).slice(0, 24)}`,
        account.email,
        account.name,
        passwordHash,
        roleId(account.role),
        created,
        changedAt,
      ],
    );
  }

  const emails = Object.values(users);
  const marks = emails.map(() => "?").join(", ");
  await query(
    `DELETE FROM sessions WHERE userId IN (SELECT id FROM users WHERE email IN (${marks}))`,
    [...emails],
  );
  await query(`DELETE FROM auth_tokens WHERE email IN (${marks})`, [...emails]);
  // The per-IP login limit is 20 in fifteen minutes and this suite spends more
  // than that across a run, so the window is cleared too. Shared between the
  // projects, which is harmless: clearing it can only make a limit more
  // generous, and no test asserts that one is still in force.
  await query("DELETE FROM rate_limits");

  return users;
}

/**
 * Clears out pages left behind by a failed run of the create/duplicate/delete
 * test, by title prefix — same idea as `resetTestUsers`, but for a resource
 * with no owning account to reset. `uniqueSlug` would otherwise hand the next
 * run's duplicate a suffixed slug it never asked for, and a title match that
 * was meant to be one row becomes two.
 */
export async function deletePagesTitled(prefix: string): Promise<void> {
  await query("DELETE FROM pages WHERE title LIKE ?", [`${prefix}%`]);
}

/** Same idea as `deletePagesTitled`, for a test's own scratch posts. */
export async function deletePostsTitled(prefix: string): Promise<void> {
  await query("DELETE FROM posts WHERE title LIKE ?", [`${prefix}%`]);
}

/** And for a scratch menu item — matched by label, since a test names those too. */
export async function deleteMenuItemsLabelled(prefix: string): Promise<void> {
  await query("DELETE FROM menu_items WHERE label LIKE ?", [`${prefix}%`]);
}

/** A Phase 8 lead and everything it owns — a `PrivateFile`, a `LeadActivity`,
 * and for a job order its items — none of which cascades on delete, since
 * `ownerId`/`leadId` are plain indexed columns, not foreign keys. */
export async function deleteInquiriesFrom(email: string): Promise<void> {
  const rows = await query("SELECT id FROM inquiries WHERE email = ?", [email]);
  const ids = rows.map((row) => row.id as string);
  if (ids.length === 0) return;
  const marks = ids.map(() => "?").join(", ");
  await query(
    `DELETE FROM private_files WHERE ownerType = 'inquiry' AND ownerId IN (${marks})`,
    ids,
  );
  await query(
    `DELETE FROM lead_activities WHERE leadType = 'inquiry' AND leadId IN (${marks})`,
    ids,
  );
  await query(`DELETE FROM inquiries WHERE id IN (${marks})`, ids);
}

export async function deleteCandidatesFrom(email: string): Promise<void> {
  const rows = await query("SELECT id FROM candidate_applications WHERE email = ?", [email]);
  const ids = rows.map((row) => row.id as string);
  if (ids.length === 0) return;
  const marks = ids.map(() => "?").join(", ");
  await query(
    `DELETE FROM private_files WHERE ownerType = 'candidate' AND ownerId IN (${marks})`,
    ids,
  );
  await query(
    `DELETE FROM lead_activities WHERE leadType = 'candidate' AND leadId IN (${marks})`,
    ids,
  );
  await query(`DELETE FROM candidate_applications WHERE id IN (${marks})`, ids);
}

export async function deleteJobOrdersFor(companyName: string): Promise<void> {
  const rows = await query("SELECT id FROM job_orders WHERE companyName = ?", [companyName]);
  const ids = rows.map((row) => row.id as string);
  if (ids.length === 0) return;
  const marks = ids.map(() => "?").join(", ");
  await query(
    `DELETE FROM private_files WHERE ownerType = 'job_order' AND ownerId IN (${marks})`,
    ids,
  );
  await query(
    `DELETE FROM lead_activities WHERE leadType = 'job_order' AND leadId IN (${marks})`,
    ids,
  );
  await query(`DELETE FROM job_order_items WHERE jobOrderId IN (${marks})`, ids);
  await query(`DELETE FROM job_orders WHERE id IN (${marks})`, ids);
}

export async function userByEmail(
  email: string,
): Promise<{ id: string; failedLoginCount: number; lockedUntil: Date | null } | null> {
  const rows = await query("SELECT id, failedLoginCount, lockedUntil FROM users WHERE email = ?", [
    email,
  ]);
  const row = rows[0];
  if (!row) return null;
  return {
    id: String(row.id),
    failedLoginCount: Number(row.failedLoginCount),
    lockedUntil: (row.lockedUntil as Date | null) ?? null,
  };
}

export async function sessionCountFor(email: string): Promise<number> {
  const rows = await query(
    "SELECT COUNT(*) AS n FROM sessions WHERE userId = (SELECT id FROM users WHERE email = ?)",
    [email],
  );
  return Number(rows[0]?.n ?? 0);
}

/** Whether the cookie's value appears in the table raw, hashed, or not at all. */
export async function sessionRowForToken(
  token: string,
): Promise<{ storedRaw: boolean; storedHashed: boolean }> {
  const rows = await query("SELECT tokenHash FROM sessions WHERE tokenHash IN (?, ?)", [
    token,
    sha256Hex(token),
  ]);
  const stored = rows.map((row) => String(row.tokenHash));
  return { storedRaw: stored.includes(token), storedHashed: stored.includes(sha256Hex(token)) };
}

/**
 * How many unused reset tokens exist for an address.
 *
 * What the "forgot password" test can check: the form answers the same thing
 * whatever happens, so the only evidence that a real request did anything is
 * the row it created.
 */
export async function unusedResetTokens(email: string): Promise<number> {
  const rows = await query(
    `SELECT COUNT(*) AS n FROM auth_tokens
      WHERE email = ? AND type = 'PASSWORD_RESET' AND usedAt IS NULL`,
    [email.toLowerCase()],
  );
  return Number(rows[0]?.n ?? 0);
}

/**
 * Put a reset token with a known value in the table, and return it.
 *
 * The application stores only `sha256(token)` — which is the point — so no test
 * can read a usable one back out, and the email goes to the server's stderr
 * where a browser test cannot reach it either. Planting one is how the reset
 * *page* gets exercised; the request half is covered by `unusedResetTokens`
 * above, and between them the two halves meet.
 */
export async function plantResetToken(email: string): Promise<string> {
  const rows = await query("SELECT id FROM users WHERE email = ?", [email]);
  const userId = rows[0]?.id;
  if (typeof userId !== "string") throw new Error(`No such test user: ${email}`);

  const token = `e2e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  await query(
    `INSERT INTO auth_tokens (id, type, tokenHash, email, userId, expiresAt, createdAt)
     VALUES (?, 'PASSWORD_RESET', ?, ?, ?, DATE_ADD(NOW(3), INTERVAL 30 MINUTE), NOW(3))`,
    [
      `tok${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
      sha256Hex(token),
      email.toLowerCase(),
      userId,
    ],
  );
  return token;
}
