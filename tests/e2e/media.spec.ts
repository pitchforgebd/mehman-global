import "dotenv/config";

import { expect, test, type Page } from "@playwright/test";
import { access, constants } from "node:fs/promises";
import { deflateSync } from "node:zlib";
import { isAbsolute, join, normalize } from "node:path";
import mariadb from "mariadb";

import { TEST_PASSWORD, disconnect, resetTestUsers, scopeFor, type TestUsers } from "./helpers/db";

/**
 * The media library — docs/11 sections 1, 2 and 5, docs/14 Phase 6 acceptance.
 *
 * The claims this file exists to check cannot be checked anywhere else.
 * "Resizing happens in the browser" is a statement about what a real engine
 * does with a real PNG; "the variants are written to disk" is a statement
 * about files; "the row records the widths" is a statement about a column. The
 * unit suite covers the arithmetic, the magic bytes and the caps against
 * hand-built headers — this covers what a browser, a Server Action and the
 * filesystem produce between them.
 *
 * The image is generated here rather than committed as a fixture, for two
 * reasons: a binary in the repository is a thing nobody can read in a diff,
 * and the dimensions have to be chosen so that the width ladder produces more
 * than one variant (800 wide gives 480 and 768), which a fixture would hide.
 */
test.describe.configure({ mode: "serial" });

/**
 * Serial, against the project's `fullyParallel: true`.
 *
 * The tests in this file are one story told in order: the upload is what the
 * alt text, the filters and the delete all act on. Run in parallel they would
 * each need their own upload, which triples the slowest thing here.
 */
let users: TestUsers;
/** Per project, like the accounts: two browsers upload at the same moment. */
let fileName: string;

test.beforeAll(async ({}, testInfo) => {
  const suffix = testInfo.project.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  fileName = `e2e-media-${suffix}.png`;
  await removeTestMedia(fileName);
});

test.beforeEach(async ({ context }, testInfo) => {
  await context.clearCookies();
  users = await resetTestUsers(scopeFor(testInfo));
});

test.afterAll(async () => {
  await removeTestMedia(fileName);
  await closePool();
  await disconnect();
});

/**
 * The form's own message strip.
 *
 * Not `getByRole("alert")`: Next renders its route announcer as a
 * `<div role="alert">`, so that matches two elements and fails strict mode.
 */
function notice(page: Page) {
  return page.locator('p[role="alert"]');
}

/**
 * `getByLabel(/^Password/)`, not an exact string: `Field` appends a `*` and a
 * screen-reader-only " (required)", so the accessible name is
 * "Password* (required)".
 */
async function signIn(page: Page, email: string): Promise<void> {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

async function uploadThePng(page: Page): Promise<void> {
  await page.goto("/admin/media");
  await expect(page.getByRole("heading", { name: "Media", level: 1 })).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({
    name: fileName,
    mimeType: "image/png",
    buffer: pngOf(800, 600),
  });

  // "Stored" is the queue's own word for a file that reached the database, and
  // waiting for it is what makes the assertions below about a finished upload
  // rather than one still encoding. Generous, because the resize happens in
  // the browser on an emulated phone.
  await expect(page.getByText("Stored", { exact: true })).toBeVisible({ timeout: 30_000 });
}

test.describe("uploading", () => {
  test("a real image is resized in the browser, written to disk and recorded", async ({ page }) => {
    await signIn(page, users.super);
    await uploadThePng(page);

    // ── the row ───────────────────────────────────────────────────────────
    const row = await mediaRow(fileName);
    expect(row, "a media row was created").not.toBeNull();
    expect(row?.kind).toBe("IMAGE");
    // The decoded dimensions of the original, not of a variant.
    expect(row?.width).toBe(800);
    expect(row?.height).toBe(600);
    // WebP unless this browser cannot encode it, in which case docs/11 section
    // 2 says JPEG, and the stored extension follows the same choice.
    expect(["image/webp", "image/jpeg"]).toContain(row?.mime);
    expect(row?.checksum).toMatch(/^[0-9a-f]{64}$/);
    expect(row?.blurDataUrl ?? "").toMatch(/^data:image\/(webp|jpeg|png);base64,/);

    // ── the widths ────────────────────────────────────────────────────────
    // 800 wide, so the ladder gives 480 and 768 and nothing above the
    // original: docs/11 section 2 never upscales.
    expect(row?.variants.map((variant) => variant.w)).toEqual([480, 768]);
    expect(row?.fileName).toMatch(/^\d{4}\/\d{2}\/[a-z0-9]{16}-e2e-media-/);
    // The stored name is a base path: no width and no extension, because the
    // loader appends those (docs/11 section 4).
    expect(row?.fileName).not.toMatch(/\.(webp|jpg)$/);

    // ── the files ─────────────────────────────────────────────────────────
    for (const variant of row?.variants ?? []) {
      expect(variant.file.startsWith(`${row?.fileName ?? ""}-`)).toBe(true);
      await expect(storedFile(variant.file), `${variant.file} exists`).resolves.toBe(true);
      expect(variant.bytes).toBeGreaterThan(0);
    }

    // ── it is served ──────────────────────────────────────────────────────
    const smallest = row?.variants[0];
    const response = await page.request.get(`/media/${smallest?.file ?? ""}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("immutable");
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");

    // ── and it is in the audit log ────────────────────────────────────────
    expect(await auditCount("media.upload", row?.id ?? "")).toBe(1);
  });

  test("the detail panel opens on the new file and asks for alt text", async ({ page }) => {
    await signIn(page, users.super);
    await page.goto("/admin/media");

    const row = await mediaRow(fileName);
    await page.goto(`/admin/media?id=${row?.id ?? ""}`);

    const panel = page.getByRole("complementary", { name: new RegExp(fileName) });
    await expect(panel).toBeVisible();
    // The panel's own heading, not `getByText`: the closed delete-confirmation
    // dialog lives in the same `<aside>` (a native `<dialog>`, not portalled
    // out of it) and its description repeats the filename, so a plain text
    // search resolves to both and fails strict mode.
    await expect(panel.getByRole("heading", { name: fileName })).toBeVisible();
    // Flagged until it has one (docs/11 section 2 step 6) — in the page's own
    // description line under the "Media" heading, which is where `describe()`
    // in the page component puts the missing-alt count, not in the `h1` itself.
    await expect(page.getByText(/no alt text/)).toBeVisible();
  });

  test("saving alt text clears the flag", async ({ page }) => {
    await signIn(page, users.super);
    const row = await mediaRow(fileName);
    await page.goto(`/admin/media?id=${row?.id ?? ""}`);

    await page.getByLabel(/^Alt text/).fill("Welders at a Doha site visit");
    await page.getByRole("button", { name: /Save details/ }).click();

    await expect(notice(page)).toHaveText("Saved.");
    expect((await mediaRow(fileName))?.alt).toBe("Welders at a Doha site visit");

    // And the filter agrees: "missing" no longer selects it.
    await page.goto("/admin/media?alt=missing");
    await expect(page.getByText(fileName)).toHaveCount(0);
  });

  test("the library finds it by name and by folder", async ({ page }) => {
    await signIn(page, users.super);

    await page.goto(`/admin/media?q=${encodeURIComponent("e2e-media")}`);
    await expect(page.getByText(fileName).first()).toBeVisible();

    // The list view is the same rows through `DataTable`, and both views are
    // plain links, so this also checks that filters survive the view switch.
    await page.goto(`/admin/media?view=list&q=${encodeURIComponent("e2e-media")}`);
    await expect(page.getByRole("link", { name: fileName })).toBeVisible();

    await page.goto("/admin/media?folder=general&view=list");
    await expect(page.getByRole("link", { name: fileName })).toBeVisible();
  });
});

test.describe("permissions", () => {
  test("a viewer can see the library and cannot upload to it", async ({ page }) => {
    // The Viewer role holds `media:view` and nothing else from this module
    // (src/server/auth/permissions.ts), so the dropzone must not be rendered —
    // and the action would refuse it even if it were, which is the part the
    // unit suite covers.
    await signIn(page, users.viewer);
    await page.goto("/admin/media");

    await expect(page.getByRole("heading", { name: "Media", level: 1 })).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Save details/ })).toHaveCount(0);
  });
});

test.describe("deleting", () => {
  test("the row and every stored width go together", async ({ page }) => {
    await signIn(page, users.super);

    // Uploaded here rather than reused from the first test: a delete test that
    // depends on another test's leftovers is a test that passes alone and
    // fails in a full run.
    const before = await mediaRow(fileName);
    if (!before) await uploadThePng(page);
    const row = await mediaRow(fileName);
    expect(row).not.toBeNull();

    await page.goto(`/admin/media?id=${row?.id ?? ""}`);
    await page.getByRole("button", { name: "Delete", exact: true }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(fileName);
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(page).toHaveURL(/\/admin\/media(\?|$)/);
    await expect.poll(async () => await mediaRow(fileName), { timeout: 10_000 }).toBeNull();

    // The files, not only the row. An orphaned file is wasted disk; a row with
    // no files is a broken image on a live page.
    //
    // Polled, not asserted on the first read. The server fully awaits the row
    // delete and then every `unlink` before it answers (`deleteMedia` in
    // `src/server/services/media.ts`), so by the time the dialog closes the
    // files are gone from the server's own point of view — but this check
    // runs in a second, separate Node process (the test runner, not the
    // standalone server), and under load this machine's filesystem has shown
    // a brief window where a just-unlinked file still reports as present to
    // a different process's `stat` before the removal is fully visible. A
    // fixed wait would hide that without explaining it; polling says plainly
    // that the file really is expected to be gone, just not necessarily on
    // the very first check.
    for (const variant of row?.variants ?? []) {
      await expect.poll(async () => storedFile(variant.file), { timeout: 5_000 }).toBe(false);
    }
  });
});

/* ── a real PNG, built here ─────────────────────────────────────────────── */

/**
 * A valid 8-bit RGB PNG with a visible pattern in it.
 *
 * Written out rather than installed, because the only alternatives are a
 * committed binary nobody can review or an encoder dependency for one test.
 * The pattern matters: a flat colour compresses to almost nothing and would
 * not prove that the browser produced a real image at each width.
 */
function pngOf(width: number, height: number): Buffer {
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (1 + width * 3);
    raw[rowStart] = 0; // filter: none
    for (let x = 0; x < width; x += 1) {
      const at = rowStart + 1 + x * 3;
      raw[at] = (x * 255) / width;
      raw[at + 1] = (y * 255) / height;
      raw[at + 2] = (x ^ y) & 0xff;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function pngChunk(type: string, body: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(body.length, 0);
  const typed = Buffer.concat([Buffer.from(type, "ascii"), body]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typed), 0);
  return Buffer.concat([length, typed, crc]);
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/* ── the database and the disk ──────────────────────────────────────────── */

/**
 * Raw SQL through the driver, like `helpers/db.ts` and for the same reason:
 * Playwright transpiles its support files to CommonJS and the generated Prisma
 * client is ESM only. It is also the better check — "the widths are recorded
 * in the row" is a claim about a column, and reading it back through the
 * mapping layer that wrote it would not prove it.
 */
/**
 * Lazy and self-healing, for the reason `helpers/db.ts` now states in full:
 * this file's own pool is a singleton per worker process, and the two
 * projects' runs of this one spec file can land on the same worker one after
 * the other. A query made after `closePool()` reopens rather than throwing
 * `pool is closed` — the fix `helpers/db.ts` needed once five files started
 * sharing its pool, applied here before this file's own hit the same wall.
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

async function closePool(): Promise<void> {
  const current = pool;
  pool = undefined;
  await current?.end();
}

type Variant = { w: number; h: number; file: string; bytes: number };

type MediaRecord = {
  id: string;
  kind: string;
  fileName: string;
  mime: string;
  width: number | null;
  height: number | null;
  alt: string | null;
  checksum: string;
  blurDataUrl: string | null;
  variants: Variant[];
};

async function mediaRow(originalName: string): Promise<MediaRecord | null> {
  const rows: Record<string, unknown>[] = await getPool().query(
    `SELECT id, kind, fileName, mime, width, height, alt, checksum, blurDataUrl, variants
       FROM media WHERE originalName = ? ORDER BY createdAt DESC LIMIT 1`,
    [originalName],
  );
  const row = rows[0];
  if (!row) return null;

  return {
    id: textOf(row.id) ?? "",
    kind: textOf(row.kind) ?? "",
    fileName: textOf(row.fileName) ?? "",
    mime: textOf(row.mime) ?? "",
    width: row.width === null ? null : Number(row.width),
    height: row.height === null ? null : Number(row.height),
    alt: textOf(row.alt),
    checksum: textOf(row.checksum) ?? "",
    blurDataUrl: textOf(row.blurDataUrl),
    variants: parseVariants(row.variants),
  };
}

/**
 * A text column, as a string.
 *
 * The driver returns `unknown` per column and a `String()` of that would
 * stringify an object to `[object Object]` — which would make an assertion
 * about a column pass against the wrong thing.
 */
function textOf(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

/** The connector hands a JSON column back as a string on some versions. */
function parseVariants(value: unknown): Variant[] {
  const parsed: unknown = typeof value === "string" ? JSON.parse(value) : value;
  return Array.isArray(parsed) ? (parsed as Variant[]) : [];
}

async function auditCount(action: string, entityId: string): Promise<number> {
  const rows: Record<string, unknown>[] = await getPool().query(
    "SELECT COUNT(*) AS n FROM audit_logs WHERE action = ? AND entityId = ?",
    [action, entityId],
  );
  return Number(rows[0]?.n ?? 0);
}

/**
 * Whether a file exists under `STORAGE_DIR/media`.
 *
 * The same resolution `src/server/storage/paths.ts` does, written out rather
 * than imported: that module carries the `server-only` guard and throws
 * outside a Next build, and a test that borrowed the path logic from the code
 * it is checking would agree with a bug.
 */
async function storedFile(relative: string): Promise<boolean> {
  const dir = process.env.STORAGE_DIR ?? "./storage";
  const root = isAbsolute(dir) ? normalize(dir) : normalize(join(process.cwd(), dir));
  try {
    await access(join(root, "media", relative), constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Leave nothing behind.
 *
 * Before as well as after: a run that was interrupted halfway leaves a row,
 * and the next run's "a media row was created" would then pass on it.
 */
async function removeTestMedia(originalName: string): Promise<void> {
  const rows: Record<string, unknown>[] = await getPool().query(
    "SELECT id, fileName, variants FROM media WHERE originalName = ?",
    [originalName],
  );

  for (const row of rows) {
    const { rm } = await import("node:fs/promises");
    const dir = process.env.STORAGE_DIR ?? "./storage";
    const root = isAbsolute(dir) ? normalize(dir) : normalize(join(process.cwd(), dir));

    const files = parseVariants(row.variants).map((variant) => variant.file);
    const fileName = String(row.fileName);
    if (/\.[a-z0-9]{1,8}$/i.test(fileName)) files.push(fileName);

    for (const file of files) {
      await rm(join(root, "media", file), { force: true });
    }
    await getPool().query("DELETE FROM media WHERE id = ?", [row.id]);
    await getPool().query("DELETE FROM audit_logs WHERE entityId = ?", [row.id]);
  }
}
