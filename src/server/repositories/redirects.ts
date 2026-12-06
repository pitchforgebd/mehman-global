import "server-only";

import { db } from "@/server/db";

/**
 * Reads for the redirects manager — Phase 9b-1 Stage 2.
 *
 * Writes, and the validation around them, live in `src/server/seo/redirects.ts`
 * (the same repository/service split `post-taxonomy.ts` already uses).
 */

export type RedirectRow = {
  readonly id: string;
  readonly fromPath: string;
  readonly toPath: string;
  readonly statusCode: number;
  readonly isActive: boolean;
  readonly hits: number;
  readonly lastHitAt: Date | null;
  readonly note: string | null;
  readonly createdAt: Date;
};

export async function listRedirects(): Promise<RedirectRow[]> {
  return await db.redirect.findMany({ orderBy: { fromPath: "asc" } });
}

export async function findRedirectById(id: string): Promise<RedirectRow | null> {
  return await db.redirect.findUnique({ where: { id } });
}

export async function redirectFromPathTaken(
  fromPath: string,
  excludeId?: string,
): Promise<boolean> {
  const existing = await db.redirect.findUnique({ where: { fromPath }, select: { id: true } });
  return Boolean(existing) && existing?.id !== excludeId;
}

/**
 * `fromPath` → `{ id, toPath }` for every **active** redirect — what the
 * loop/chain checks in `src/server/seo/redirects.ts` walk. Inactive redirects
 * are excluded because `proxy.ts`'s own `activeRedirects()` excludes them too
 * (`matchRedirect` never sees a disabled row), so a chain through a disabled
 * redirect is not a chain a visitor can actually hit.
 */
export async function activeRedirectsByFromPath(): Promise<
  Map<string, { readonly id: string; readonly toPath: string }>
> {
  const rows = await db.redirect.findMany({
    where: { isActive: true },
    select: { id: true, fromPath: true, toPath: true },
  });
  return new Map(rows.map((row) => [row.fromPath, { id: row.id, toPath: row.toPath }]));
}
