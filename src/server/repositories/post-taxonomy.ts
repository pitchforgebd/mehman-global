import "server-only";

import { db } from "@/server/db";

/**
 * The small reads `post-taxonomy.ts`'s service needs that are not already one
 * of `src/server/repositories/posts.ts`'s own lookups (`listPostCategories`,
 * `listPostTags` — the categories/tags admin lists and the editor's checkbox
 * lists both read those, with no second fetch).
 */

export async function categorySlugAvailable(slug: string, excludeId?: string): Promise<boolean> {
  const existing = await db.postCategory.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === excludeId;
}

export async function tagSlugAvailable(slug: string, excludeId?: string): Promise<boolean> {
  const existing = await db.postTag.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === excludeId;
}

export type TagRow = { readonly id: string; readonly name: string; readonly slug: string };

/**
 * An exact, case-insensitive match on the name — what "find" means for
 * find-or-create. A tag typed as "Welding" should reuse the "welding" row
 * created yesterday from a different post, not make a second one that only
 * differs in case.
 */
export async function findTagByName(name: string): Promise<TagRow | null> {
  return await db.postTag.findFirst({
    where: { name: { equals: name } },
    select: { id: true, name: true, slug: true },
  });
}
