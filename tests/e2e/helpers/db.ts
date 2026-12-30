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

/**
 * D-153: this file deletes and rewrites real rows (`clearSiteSetting`,
 * `resetTestUsers`, and others) and for a long time that ran against
 * whichever database `.env`'s `DATABASE_URL` named — the same one the dev
 * server and the admin UI use, because `playwright.config.ts`'s `webServer`
 * had no override and this file's own `import "dotenv/config"` loads `.env`
 * directly. Running `branding.spec.ts` wiped the owner's real Branding
 * settings (site name, colours, logo, favicon) this way, with no snapshot
 * anywhere to recover from. `playwright.config.ts` now points every e2e
 * process at `.env.test` instead, but this check stays as the second,
 * independent gate: if that wiring is ever bypassed or misconfigured, a
 * database name that doesn't look like a test one stops this module cold
 * before it opens a connection, rather than quietly deleting production data
 * again.
 */
const dbName = process.env.DB_NAME ?? "mehman_global";
if (!/test/i.test(dbName)) {
  throw new Error(
    `tests/e2e/helpers/db.ts refuses to run against database "${dbName}" — its name ` +
      `does not contain "test". This module deletes rows outright; it must only ever ` +
      `point at a disposable test database. Check that .env.test is being loaded ` +
      `(see playwright.config.ts) and that it names a database such as ` +
      `"mehman_global_test", not the real one.`,
  );
}

function getPool(): ReturnType<typeof mariadb.createPool> {
  pool ??= mariadb.createPool({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: dbName,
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
  /** The "Documents Manager" role: office staff who keep spreadsheets and nothing else. */
  readonly hr: string;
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
    hr: `e2e-hr-${suffix}@example.test`,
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
  const roles = await query("SELECT id, name FROM roles WHERE name IN (?, ?, ?)", [
    "Super Admin",
    "Viewer",
    "Documents Manager",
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
    { email: users.hr, name: "E2E HR", role: "Documents Manager", first: false },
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
/**
 * Removes the Gallery, Videos, Clients and Company documents rows a run of
 * `managed-content.spec.ts` created, by a name prefix unique to that run. The
 * uploaded media files stay, as they do for every other spec.
 */
/** Removes the office spreadsheets a run of `documents.spec.ts` created, by title prefix. */
export async function deleteDocumentsLike(prefix: string): Promise<void> {
  await query("DELETE FROM sheet_documents WHERE title LIKE ?", [`${prefix}%`]);
}

export async function deleteManagedContentLike(prefix: string): Promise<void> {
  const like = `${prefix}%`;
  await query("DELETE FROM gallery_albums WHERE title LIKE ?", [like]);
  await query("DELETE FROM videos WHERE title LIKE ?", [like]);
  await query("DELETE FROM clients WHERE name LIKE ?", [like]);
  await query("DELETE FROM pages WHERE isServicePage = 1 AND title LIKE ?", [like]);
  await query("DELETE FROM company_documents WHERE title LIKE ?", [like]);
}

/** The D-168 screens' rows, by the prefix a spec gave them. */
export async function deleteSiteModulesLike(prefix: string): Promise<void> {
  const like = `${prefix}%`;
  await query("DELETE FROM hero_slides WHERE title LIKE ?", [like]);
  await query("DELETE FROM welcome_popups WHERE name LIKE ?", [like]);
  await query("DELETE FROM offerings WHERE title LIKE ?", [like]);
  await query("DELETE FROM countries WHERE name LIKE ?", [like]);
  await query("DELETE FROM clients WHERE name LIKE ?", [like]);
  await query("DELETE FROM pages WHERE isServicePage = 1 AND title LIKE ?", [like]);
  await query("DELETE FROM team_members WHERE name LIKE ?", [like]);
}

/** Back to the Team section's default heading (D-173). */
export async function deleteTeamHeading(): Promise<void> {
  await query("DELETE FROM site_settings WHERE `group` = 'team'");
}

export async function deletePostsTitled(prefix: string): Promise<void> {
  await query("DELETE FROM posts WHERE title LIKE ?", [`${prefix}%`]);
}

/**
 * Write a `SiteSetting` row directly — Phase 9a's e2e specs use this to flip
 * `maintenance.enabled` without going through the save form, and to restore
 * it afterwards. Raw SQL rather than Prisma for the same reason every other
 * helper here is: the generated client is ESM-only and Playwright's support
 * files are transpiled to CommonJS.
 */
export async function upsertSiteSetting(
  group: string,
  data: Record<string, unknown>,
): Promise<void> {
  await query(
    "INSERT INTO site_settings (`group`, data, updatedAt) VALUES (?, ?, NOW()) " +
      "ON DUPLICATE KEY UPDATE data = ?, updatedAt = NOW()",
    [group, JSON.stringify(data), JSON.stringify(data)],
  );
}

/** Delete a `SiteSetting` row, so a group falls back to its schema defaults. */
/** A settings row's data as stored, so a test can put it back exactly; null when absent. */
export async function readSiteSetting(group: string): Promise<Record<string, unknown> | null> {
  const [row] = await query("SELECT data FROM site_settings WHERE `group` = ?", [group]);
  if (!row) return null;
  const data = row["data"];
  return (typeof data === "string" ? JSON.parse(data) : data) as Record<string, unknown>;
}

export async function clearSiteSetting(group: string): Promise<void> {
  await query("DELETE FROM site_settings WHERE `group` = ?", [group]);
}

/** And for a scratch menu item — matched by label, since a test names those too. */
export async function deleteMenuItemsLabelled(prefix: string): Promise<void> {
  await query("DELETE FROM menu_items WHERE label LIKE ?", [`${prefix}%`]);
}

/** A scratch `Redirect` row, by its `fromPath` — Phase 9b-1's e2e specs. */
export async function deleteRedirectFrom(fromPath: string): Promise<void> {
  await query("DELETE FROM redirects WHERE fromPath = ?", [fromPath]);
}

/**
 * Plants a `NotFoundLog` row directly, the same way `upsertSiteSetting`
 * bypasses its own save form — Phase 9b-1's 404-monitor spec needs a known
 * row to triage without waiting on `proxy.ts`'s real 404 path and its own
 * 5s memo of active redirects/known paths.
 */
export async function insertNotFoundLog(
  path: string,
  referrer: string | null = null,
): Promise<void> {
  await query(
    "INSERT INTO not_found_logs (path, hits, referrer, lastSeenAt, resolved) " +
      "VALUES (?, 1, ?, NOW(), false) " +
      "ON DUPLICATE KEY UPDATE hits = 1, referrer = ?, lastSeenAt = NOW(), resolved = false",
    [path, referrer, referrer],
  );
}

/** Cleanup for the row above, or any `NotFoundLog` a test's own 404 created. */
export async function deleteNotFoundLogFor(path: string): Promise<void> {
  await query("DELETE FROM not_found_logs WHERE path = ?", [path]);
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

export type SeededCandidate = { readonly id: string; readonly email: string };

/**
 * Inserts a `CandidateApplication` (and a `PrivateFile` for its CV) directly
 * — for a Phase 8b admin-screen test, which needs a row to already exist
 * rather than going through the public submission pipeline. The id is
 * deterministic from the email, the same `sha256Hex`-prefix idiom
 * `resetTestUsers` uses, so re-running a test upserts the same row instead
 * of accumulating duplicates.
 */
export async function seedCandidate(input: {
  readonly email: string;
  readonly fullName?: string;
  readonly position?: string;
  readonly status?: string;
}): Promise<SeededCandidate> {
  const id = `e2ecand${sha256Hex(input.email).slice(0, 23)}`;
  const fileId = `e2efile${sha256Hex(`${input.email}:cv`).slice(0, 23)}`;

  await query(
    `INSERT INTO private_files (id, path, mime, sizeBytes, checksum, ownerType, ownerId, purpose, createdAt)
     VALUES (?, ?, 'application/pdf', 9, ?, 'candidate', ?, 'cv', NOW(3))
     ON DUPLICATE KEY UPDATE path = VALUES(path)`,
    [fileId, `2026/01/${fileId}.pdf`, sha256Hex(fileId), id],
  );

  await query(
    `INSERT INTO candidate_applications
       (id, fullName, phone, email, position, country, cvFileId, status, source, createdAt, updatedAt)
     VALUES (?, ?, '+8801000000000', ?, ?, 'Bangladesh', ?, ?, 'cv-form', NOW(3), NOW(3))
     ON DUPLICATE KEY UPDATE status = VALUES(status), fullName = VALUES(fullName)`,
    [
      id,
      input.fullName ?? "E2E Candidate",
      input.email,
      input.position ?? "Electrician",
      fileId,
      input.status ?? "NEW",
    ],
  );

  return { id, email: input.email };
}

function testId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** A minimal `Inquiry` row, seeded directly rather than through the public
 * form — the submission pipeline itself is `forms-submission.spec.ts`'s
 * subject; these admin specs are about what happens to a lead once it
 * exists. */
export async function insertTestInquiry(overrides: {
  email: string;
  name: string;
}): Promise<string> {
  const id = testId("e2einq");
  await query(
    `INSERT INTO inquiries (id, type, name, email, message, status, createdAt, updatedAt)
     VALUES (?, 'CONTACT', ?, ?, 'Seeded by an e2e test.', 'NEW', NOW(3), NOW(3))`,
    [id, overrides.name, overrides.email],
  );
  return id;
}

/** Same idea, for a minimal `JobOrder` row. */
export async function insertTestJobOrder(overrides: {
  email: string;
  companyName: string;
}): Promise<string> {
  const id = testId("e2ejo");
  await query(
    `INSERT INTO job_orders
       (id, referenceNo, companyName, orderDate, country, contactPerson, email, phone,
        conditions, totalQuantity, status, createdAt, updatedAt)
     VALUES (?, ?, ?, CURDATE(), 'Saudi Arabia', 'E2E Contact', ?, '+8801700000000',
             '{}', 0, 'NEW', NOW(3), NOW(3))`,
    [id, `JO-E2E-${id.slice(-6)}`, overrides.companyName, overrides.email],
  );
  return id;
}

/** The most recent `EmailLog` row queued/sent for a lead, if any — what a
 * reply-by-email test checks for rather than a real inbox. */
export async function findEmailLogFor(
  relatedType: "inquiry" | "job_order" | "candidate",
  relatedId: string,
): Promise<{ id: string; status: string; toAddress: string; subject: string } | null> {
  const rows = await query(
    `SELECT id, status, toAddress, subject FROM email_logs
      WHERE relatedType = ? AND relatedId = ?
      ORDER BY createdAt DESC LIMIT 1`,
    [relatedType, relatedId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: String(row.id),
    status: String(row.status),
    toAddress: String(row.toAddress),
    subject: String(row.subject),
  };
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

  // Capitals, as a real token has: the proxy once lowercased them (D-176).
  const token = `E2E-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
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

/** The newest application from `email`: its id, its CV's id, and where that CV is stored. */
export async function applicationOf(
  email: string,
): Promise<{ id: string; cvFileId: string; path: string; experience: string } | null> {
  const rows = await query(
    `SELECT a.id, a.cvFileId, a.experience, f.path FROM candidate_applications a
       JOIN private_files f ON f.id = a.cvFileId
      WHERE a.email = ? ORDER BY a.createdAt DESC LIMIT 1`,
    [email],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: String(row["id"]),
    cvFileId: String(row["cvFileId"]),
    path: String(row["path"]),
    experience: String(row["experience"]),
  };
}

/** The `conditions` a company's newest job demand was saved with. */
export async function conditionsOf(company: string): Promise<string> {
  const rows = await query(
    "SELECT conditions FROM job_orders WHERE companyName = ? ORDER BY createdAt DESC LIMIT 1",
    [company],
  );
  const value: unknown = rows[0]?.["conditions"];
  return typeof value === "string" ? value : JSON.stringify(value ?? null);
}
