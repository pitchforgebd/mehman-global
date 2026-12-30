import "server-only";

import { parseCsv, toCsv } from "@/lib/csv";
import { fail, ok, type Result } from "@/lib/result";
import { routes } from "@/content/fixtures/routes";
import { isReservedSlug } from "@/lib/reserved-slugs";
import { db } from "@/server/db";
import {
  activeRedirectsByFromPath,
  listRedirects,
  redirectFromPathTaken,
  type RedirectRow,
} from "@/server/repositories/redirects";

/**
 * The redirects manager's writes — Phase 9b-1 Stage 2, closing D-095.
 *
 * `proxy.ts` only ever reads `isActive` redirects, one hop, by exact
 * `fromPath` (`matchRedirect`, 5s memo). Everything here exists to stop a
 * row being saved that `proxy.ts` would mishandle: a redirect that shadows a
 * real page, one that loops back on itself, or one that silently chains
 * through another redirect and costs a visitor a second hop.
 */

const STATUS_CODES = [301, 302, 307, 308, 410] as const;
export type RedirectStatusCode = (typeof STATUS_CODES)[number];

/**
 * Paths `proxy.ts` never offers to the redirect lookup at all (`PASSTHROUGH`
 * in `src/proxy.ts`) — duplicated rather than imported, since that file is
 * the edge middleware and this is a `server-only` admin service; the two
 * lists are small and must be kept in step by hand if either ever changes.
 */
const RESERVED_PATHS = [
  /^\/api\//,
  /^\/admin(\/|$)/,
  /^\/_next\//,
  /^\/_styleguide(\/|$)/,
  /^\/_404$/,
  /^\/(sitemap\.xml|robots\.txt|manifest\.webmanifest|favicon\.ico|llms\.txt)$/,
];

const STATIC_PATHS = new Set(routes.map((route) => route.path));

/**
 * Whether `path` already answers to something real — the fixed route
 * catalogue (`content/fixtures/routes.ts`, present under every content
 * source) plus whatever the CMS has created (`Page`/`Post`/`PostCategory`,
 * checked by slug regardless of status: a redirect sitting on a **draft**
 * page's future address would silently out-rank the page the moment it is
 * published, since `proxy.ts` checks redirects before `isKnownPath`).
 */
async function isLivePath(path: string): Promise<boolean> {
  if (STATIC_PATHS.has(path)) return true;
  if (RESERVED_PATHS.some((pattern) => pattern.test(path))) return true;
  // The list pages the dashboard fills: /team, /countries and the rest.
  if (isReservedSlug(path.slice(1))) return true;

  if (path.startsWith("/blog/category/")) {
    const slug = path.slice("/blog/category/".length);
    return Boolean(await db.postCategory.findUnique({ where: { slug }, select: { id: true } }));
  }
  if (path.startsWith("/blog/")) {
    const slug = path.slice("/blog/".length);
    return Boolean(await db.post.findUnique({ where: { slug }, select: { id: true } }));
  }
  const slug = path.slice(1);
  return Boolean(await db.page.findUnique({ where: { slug }, select: { id: true } }));
}

function normalizePath(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed.startsWith("/")) return null;
  if (/\s/.test(trimmed)) return null;
  // As the proxy sees it: the path alone, in small letters, with anything that
  // is not plain ASCII percent-encoded. Stored any other way it never matched.
  const path = (trimmed.split(/[?#]/)[0] ?? "").replace(/\/+$/, "") || "/";
  try {
    return encodeURI(decodeURI(path)).toLowerCase();
  } catch {
    return null;
  }
}

function isAbsoluteUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

/**
 * Follows `toPath` through other **active** redirects, up to 10 hops, and
 * reports the final stop — `null` if `toPath` is not itself redirected
 * anywhere. `excludeId` is the row being saved: its own previous `toPath`
 * must not be consulted, or editing a redirect could "chain" through the
 * stale version of itself.
 */
function chainTargetFrom(
  active: Map<string, { readonly id: string; readonly toPath: string }>,
  toPath: string,
  excludeId: string | undefined,
): string | null {
  if (isAbsoluteUrl(toPath)) return null;

  let current = toPath;
  let finalPath: string | null = null;

  for (let hop = 0; hop < 10; hop++) {
    const next = active.get(current);
    if (!next || next.id === excludeId) break;
    finalPath = next.toPath;
    if (isAbsoluteUrl(finalPath)) break;
    current = finalPath;
  }

  return finalPath;
}

/**
 * Whether redirecting `fromPath` to `toPath` would loop — directly (same
 * path) or by walking `toPath` through other active redirects and landing
 * back on `fromPath`. Unlike `chainTargetFrom`, this always rejects rather than
 * warning: an infinite redirect is not a two-hop inconvenience, it is a
 * visitor's browser refusing to load the page at all.
 */
async function wouldLoop(
  fromPath: string,
  toPath: string,
  excludeId: string | undefined,
): Promise<boolean> {
  if (isAbsoluteUrl(toPath)) return false;
  if (toPath === fromPath) return true;

  const active = await activeRedirectsByFromPath();
  let current = toPath;
  const seen = new Set<string>([fromPath]);

  for (let hop = 0; hop < 10; hop++) {
    if (seen.has(current)) return true;
    seen.add(current);
    const next = active.get(current);
    if (!next || next.id === excludeId) return false;
    if (isAbsoluteUrl(next.toPath)) return false;
    current = next.toPath;
  }
  return false;
}

export type SavedRedirect = {
  readonly id: string;
  readonly fromPath: string;
  readonly toPath: string;
  /**
   * Set when `toPath` itself redirects elsewhere — not an error, since
   * `proxy.ts` still serves it correctly in two hops, but worth surfacing so
   * the editor can point this row straight at `finalPath` instead.
   */
  readonly chainWarning: string | null;
  readonly finalPath: string | null;
};

export type RedirectInput = {
  readonly fromPath: string;
  readonly toPath: string;
  readonly statusCode: RedirectStatusCode;
  readonly isActive: boolean;
  readonly note: string | null;
};

async function validate(
  input: RedirectInput,
  excludeId?: string,
): Promise<{ fromPath: string; toPath: string } | { error: string }> {
  const fromPath = normalizePath(input.fromPath);
  if (!fromPath) return { error: `The "from" address must start with / and contain no spaces.` };

  const toPath = isAbsoluteUrl(input.toPath) ? input.toPath.trim() : normalizePath(input.toPath);
  if (!toPath) {
    return { error: `The "to" address must start with /, or be a full https:// URL.` };
  }

  if (await redirectFromPathTaken(fromPath, excludeId)) {
    return { error: `A redirect from "${fromPath}" already exists.` };
  }

  if (await isLivePath(fromPath)) {
    return { error: `"${fromPath}" is a real page, post or category — it cannot be redirected.` };
  }

  if (input.statusCode !== 410 && (await wouldLoop(fromPath, toPath, excludeId))) {
    return { error: `That would send "${fromPath}" back to itself in a loop.` };
  }

  return { fromPath, toPath };
}

function chainInfo(
  active: Map<string, { readonly id: string; readonly toPath: string }>,
  toPath: string,
  statusCode: RedirectStatusCode,
  excludeId: string | undefined,
): { chainWarning: string | null; finalPath: string | null } {
  if (statusCode === 410) return { chainWarning: null, finalPath: null };
  const finalPath = chainTargetFrom(active, toPath, excludeId);
  if (!finalPath) return { chainWarning: null, finalPath: null };
  return {
    chainWarning: `This chains through another redirect to "${finalPath}" — visitors take two hops. Point it straight there instead.`,
    finalPath,
  };
}

async function chainInfoFor(
  toPath: string,
  statusCode: RedirectStatusCode,
  excludeId: string | undefined,
): Promise<{ chainWarning: string | null; finalPath: string | null }> {
  const active = await activeRedirectsByFromPath();
  return chainInfo(active, toPath, statusCode, excludeId);
}

/**
 * Every redirect with its chain info attached, for the list screen — one
 * `activeRedirectsByFromPath()` query shared across all rows rather than one
 * per row, since `chainInfoFor` alone would be an N+1 the moment the table
 * has more than a couple of entries.
 */
export type RedirectListRow = RedirectRow & {
  readonly chainWarning: string | null;
  readonly finalPath: string | null;
};

export async function listRedirectsWithChainInfo(): Promise<RedirectListRow[]> {
  const [rows, active] = await Promise.all([listRedirects(), activeRedirectsByFromPath()]);
  return rows.map((row) => ({
    ...row,
    ...chainInfo(active, row.toPath, row.statusCode as RedirectStatusCode, row.id),
  }));
}

export async function createRedirect(input: RedirectInput): Promise<Result<SavedRedirect>> {
  const validated = await validate(input);
  if ("error" in validated) return fail(validated.error);

  const row = await db.redirect.create({
    data: {
      fromPath: validated.fromPath,
      toPath: validated.toPath,
      statusCode: input.statusCode,
      isActive: input.isActive,
      note: input.note,
    },
  });

  const chain = await chainInfoFor(row.toPath, input.statusCode, row.id);
  return ok({ id: row.id, fromPath: row.fromPath, toPath: row.toPath, ...chain });
}

export async function updateRedirect(
  id: string,
  input: RedirectInput,
): Promise<Result<SavedRedirect>> {
  const current = await db.redirect.findUnique({ where: { id }, select: { id: true } });
  if (!current) return fail("That redirect no longer exists.");

  const validated = await validate(input, id);
  if ("error" in validated) return fail(validated.error);

  await db.redirect.update({
    where: { id },
    data: {
      fromPath: validated.fromPath,
      toPath: validated.toPath,
      statusCode: input.statusCode,
      isActive: input.isActive,
      note: input.note,
    },
  });

  const chain = await chainInfoFor(validated.toPath, input.statusCode, id);
  return ok({ id, fromPath: validated.fromPath, toPath: validated.toPath, ...chain });
}

export type DeletedRedirect = { readonly id: string; readonly fromPath: string };

export async function deleteRedirect(id: string): Promise<Result<DeletedRedirect>> {
  const redirect = await db.redirect.findUnique({
    where: { id },
    select: { id: true, fromPath: true },
  });
  if (!redirect) return fail("That redirect no longer exists.");

  await db.redirect.delete({ where: { id } });
  return ok(redirect);
}

/* ── CSV import/export ───────────────────────────────────────────────────── */

const CSV_COLUMNS: readonly {
  readonly header: string;
  readonly value: (row: RedirectRow) => string | number | null;
}[] = [
  { header: "From", value: (row) => row.fromPath },
  { header: "To", value: (row) => row.toPath },
  { header: "Status", value: (row) => row.statusCode },
  { header: "Active", value: (row) => (row.isActive ? "yes" : "no") },
  { header: "Note", value: (row) => row.note },
];

export async function exportRedirectsCsv(): Promise<string> {
  const rows = await listRedirects();
  return toCsv(rows, CSV_COLUMNS);
}

export type ImportSummary = {
  readonly created: number;
  readonly updated: number;
  readonly errors: readonly string[];
};

/**
 * One row at a time, in file order, each through the same `validate()` the
 * single-row form uses — a CSV re-export of this same screen's own columns
 * round-trips cleanly, and a hand-edited file gets the identical "that's a
 * real page" / "that would loop" messages, just keyed by row number instead
 * of by a form field.
 */
export async function importRedirectsCsv(text: string): Promise<Result<ImportSummary>> {
  let parsedRows: Record<string, string>[];
  try {
    parsedRows = parseCsv(text);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not read that CSV file.");
  }

  let created = 0;
  let updated = 0;
  const errors: string[] = [];

  for (const [index, row] of parsedRows.entries()) {
    const rowNumber = index + 1;
    const fromPath = row.From ?? row.from ?? "";
    const toPath = row.To ?? row.to ?? "";
    const statusRaw = Number.parseInt(row.Status ?? row.status ?? "301", 10);
    const statusCode = STATUS_CODES.find((code) => code === statusRaw) ?? 301;
    const activeRaw = (row.Active ?? row.active ?? "yes").trim().toLowerCase();
    const isActive = activeRaw !== "no" && activeRaw !== "false" && activeRaw !== "0";
    const note = (row.Note ?? row.note ?? "").trim() || null;

    if (!fromPath.trim() || !toPath.trim()) {
      errors.push(`Row ${rowNumber}: both "From" and "To" are required.`);
      continue;
    }

    const existing = await db.redirect.findUnique({
      where: { fromPath: normalizePath(fromPath) ?? fromPath },
      select: { id: true },
    });

    const input: RedirectInput = { fromPath, toPath, statusCode, isActive, note };
    const result = existing
      ? await updateRedirect(existing.id, input)
      : await createRedirect(input);

    if (!result.ok) {
      errors.push(`Row ${rowNumber} (${fromPath}): ${result.error}`);
      continue;
    }
    if (existing) updated++;
    else created++;
  }

  return ok({ created, updated, errors });
}
