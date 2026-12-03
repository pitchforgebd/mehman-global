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

/**
 * Blog categories, for the `reference: "category"` field type (docs/04
 * section 4, `blog-feed`'s `categoryId`).
 *
 * `PostCategory` has no admin screen of its own yet either — same story as
 * `searchPosts` above, and the same answer: a category a fixture or a seed
 * already created is still something a section should be able to point at.
 */
export type CategoryOption = { readonly id: string; readonly name: string; readonly slug: string };

export async function searchCategories(q?: string, limit = 20): Promise<CategoryOption[]> {
  const rows = await db.postCategory.findMany({
    where: q ? { name: { contains: q } } : {},
    orderBy: { sortOrder: "asc" },
    take: limit,
    select: { id: true, name: true, slug: true },
  });
  return rows;
}
