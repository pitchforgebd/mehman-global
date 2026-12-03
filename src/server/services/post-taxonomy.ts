import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { slugify } from "@/lib/slug";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import {
  categorySlugAvailable,
  findTagByName,
  tagSlugAvailable,
} from "@/server/repositories/post-taxonomy";

/**
 * Categories and tags — Phase 7b Stage 1, docs/06 section 1's taxonomy
 * screens.
 *
 * **Judgment call, recorded here rather than left implicit: delete-while-in-use
 * is allowed, not refused.** `media.ts`'s `deleteMedia` refuses (unless
 * `force`) because an orphaned cover reference is a broken `<img>` on a live
 * page — a real defect with nothing to fall back to. A post that loses a
 * category or a tag is not broken the same way: `PostCategoryOnPost` and
 * `PostTagOnPost` both cascade (`prisma/schema.prisma`), the public read
 * already treats a post's categories/tags as "however many it has", and
 * `PostSummary` only ever reads `categories[0]` anyway (docs/03's own public
 * contract, Phase 3). So deleting "Marine" here never leaves a page pointing
 * at nothing — it leaves the posts that used it with one fewer chip, which is
 * what deleting a category is supposed to do. Both categories and tags follow
 * this same rule, for the same reason.
 *
 * Both tables feed the public blog's filter chips and category pages
 * (`loadCategories` in `src/content/sources/database.ts`, cached under the
 * `"posts"` tag), so every write here calls `publishContent(["posts"])` —
 * not because a `Post` row changed, but because what the public site shows
 * about categories and tags did.
 */

async function uniqueCategorySlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  let suffix = 2;
  while (suffix < 1000) {
    if (await categorySlugAvailable(slug, excludeId)) return slug;
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  throw new Error(`Could not find a free category slug starting from "${base}"`);
}

async function uniqueTagSlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  let suffix = 2;
  while (suffix < 1000) {
    if (await tagSlugAvailable(slug, excludeId)) return slug;
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  throw new Error(`Could not find a free tag slug starting from "${base}"`);
}

/* ── categories ─────────────────────────────────────────────────────────── */

export type CategoryInput = {
  readonly name: string;
  readonly slug?: string | undefined;
  readonly description: string | null;
  readonly sortOrder: number;
};

export type SavedCategory = { readonly id: string; readonly slug: string };

export async function createCategory(input: CategoryInput): Promise<Result<SavedCategory>> {
  const name = input.name.trim();
  if (!name) return fail("Give the category a name first.");

  const base = slugify(input.slug?.trim() || name) || "category";
  const slug = await uniqueCategorySlug(base);

  const row = await db.postCategory.create({
    data: {
      name: name.slice(0, 80),
      slug,
      description: input.description,
      sortOrder: input.sortOrder,
    },
    select: { id: true, slug: true },
  });

  await publishContent(["posts"]);
  return ok(row);
}

export async function updateCategory(
  id: string,
  input: CategoryInput,
): Promise<Result<SavedCategory>> {
  const current = await db.postCategory.findUnique({ where: { id }, select: { slug: true } });
  if (!current) return fail("That category no longer exists.");

  const name = input.name.trim();
  if (!name) return fail("Give the category a name first.");

  const requestedSlug = slugify(input.slug?.trim() || name) || "category";
  const slug =
    requestedSlug === current.slug ? current.slug : await uniqueCategorySlug(requestedSlug, id);

  await db.postCategory.update({
    where: { id },
    data: {
      name: name.slice(0, 80),
      slug,
      description: input.description,
      sortOrder: input.sortOrder,
    },
  });

  await publishContent(["posts"]);
  return ok({ id, slug });
}

export type DeletedCategory = { readonly id: string; readonly name: string };

export async function deleteCategory(id: string): Promise<Result<DeletedCategory>> {
  const category = await db.postCategory.findUnique({
    where: { id },
    select: { id: true, name: true },
  });
  if (!category) return fail("That category no longer exists.");

  await db.postCategory.delete({ where: { id } });
  await publishContent(["posts"]);

  return ok(category);
}

/* ── tags ───────────────────────────────────────────────────────────────── */

export type TagInput = { readonly name: string; readonly slug?: string | undefined };
export type SavedTag = { readonly id: string; readonly slug: string };

export async function createTag(input: TagInput): Promise<Result<SavedTag>> {
  const name = input.name.trim();
  if (!name) return fail("Give the tag a name first.");

  const base = slugify(input.slug?.trim() || name) || "tag";
  const slug = await uniqueTagSlug(base);

  const row = await db.postTag.create({
    data: { name: name.slice(0, 60), slug },
    select: { id: true, slug: true },
  });

  await publishContent(["posts"]);
  return ok(row);
}

export async function updateTag(id: string, input: TagInput): Promise<Result<SavedTag>> {
  const current = await db.postTag.findUnique({ where: { id }, select: { slug: true } });
  if (!current) return fail("That tag no longer exists.");

  const name = input.name.trim();
  if (!name) return fail("Give the tag a name first.");

  const requestedSlug = slugify(input.slug?.trim() || name) || "tag";
  const slug =
    requestedSlug === current.slug ? current.slug : await uniqueTagSlug(requestedSlug, id);

  await db.postTag.update({ where: { id }, data: { name: name.slice(0, 60), slug } });

  await publishContent(["posts"]);
  return ok({ id, slug });
}

export type DeletedTag = { readonly id: string; readonly name: string };

export async function deleteTag(id: string): Promise<Result<DeletedTag>> {
  const tag = await db.postTag.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!tag) return fail("That tag no longer exists.");

  await db.postTag.delete({ where: { id } });
  await publishContent(["posts"]);

  return ok(tag);
}

export type FoundOrCreatedTag = {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
};

/**
 * Find a tag by name, or create it — the post editor's inline "new tag" field
 * (docs/06 section 1: tags have no fixed list, the same idea the category
 * fixtures already model). Reused on the next post that types the same name,
 * matched case-insensitively so "Welding" and "welding" are one tag.
 */
export async function findOrCreateTag(name: string): Promise<Result<FoundOrCreatedTag>> {
  const trimmed = name.trim();
  if (!trimmed) return fail("Type a tag name first.");

  const existing = await findTagByName(trimmed);
  if (existing) return ok(existing);

  const slug = await uniqueTagSlug(slugify(trimmed) || "tag");
  const row = await db.postTag.create({
    data: { name: trimmed.slice(0, 60), slug },
    select: { id: true, name: true, slug: true },
  });

  await publishContent(["posts"]);
  return ok(row);
}
