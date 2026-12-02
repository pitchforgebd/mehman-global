import "server-only";

import { db } from "@/server/db";

/**
 * The lookups behind `LinkValuePicker` — docs/04 section 3.
 *
 * Posts have no admin screens of their own yet (Phase 7b), but the `Post`
 * table already exists and a `link` field has to offer a search over it
 * regardless of whether anything has been written through the CMS — a
 * fixture-seeded post is still something a page should be able to link to.
 * Pages have their own repository already (`searchPages` in
 * `repositories/pages.ts`); this file is for the lookups that do not belong
 * to one screen's repository.
 */
export type PostOption = { readonly id: string; readonly title: string; readonly slug: string };

export async function searchPosts(q?: string, limit = 20): Promise<PostOption[]> {
  const rows = await db.post.findMany({
    where: q ? { title: { contains: q } } : {},
    orderBy: { title: "asc" },
    take: limit,
    select: { id: true, title: true, slug: true },
  });
  return rows;
}
