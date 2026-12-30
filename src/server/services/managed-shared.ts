import "server-only";

import { db } from "@/server/db";
import type { MediaKind } from "@/generated/prisma/client";

/**
 * What the four dashboard-content services have in common: checking that a
 * media id is a real file of the right kind before it is linked, and writing a
 * new display order.
 */

/**
 * Why `ids` cannot be used as `kinds`, or null when they all can.
 *
 * The id comes from the browser, so it is checked rather than trusted: a
 * Gallery image must be an image, and a company document's PDF must be a PDF.
 * Without it a crafted request could point a logo at somebody's CV.
 */
export async function mediaProblem(
  ids: readonly string[],
  kinds: readonly MediaKind[],
  what: string,
): Promise<string | null> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return null;
  const rows = await db.media.findMany({
    where: { id: { in: unique } },
    select: { id: true, kind: true },
  });
  if (rows.length !== unique.length) return `One of the ${what} files no longer exists.`;
  if (rows.some((row) => !kinds.includes(row.kind)))
    return `One of the ${what} files is the wrong type.`;
  return null;
}

/** `ids` must be exactly the rows in `existing`, in a new order; anything else is a stale screen. */
export function sameMembers(ids: readonly string[], existing: readonly string[]): boolean {
  if (ids.length !== existing.length) return false;
  const known = new Set(existing);
  return ids.every((id) => known.has(id)) && new Set(ids).size === ids.length;
}

/** The place after the last entry. A count would repeat a number once something was deleted. */
export function nextPosition(last: {
  readonly _max: { readonly sortOrder: number | null };
}): number {
  return (last._max.sortOrder ?? -1) + 1;
}
