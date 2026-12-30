import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { readingMinutesOf } from "@/lib/reading-time";
import { slugify } from "@/lib/slug";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { pingIndexNow } from "@/server/seo/indexnow";
import type { PostStatus, Prisma } from "@/generated/prisma/client";

/**
 * What happens to a `Post` between the editor and the database — Phase 7b
 * Stage 1, the other half of docs/06 section 1.
 *
 * This is `src/server/services/pages.ts`'s own shape, read across from pages
 * to posts: create, the one full-field update that stands in for both a
 * draft save and a publish, delete, and restoring a revision. Posts have no
 * `hasUnpublishedChanges` column and no separate Settings/Content split — the
 * editor is one form with one save — so there is correspondingly one update
 * function rather than `updatePageSettings` plus `saveSectionsAction` plus
 * `publishPage`.
 */

const EMPTY_BODY: Prisma.InputJsonValue = { type: "doc", content: [{ type: "paragraph" }] };

/**
 * A revision snapshot's own id list, narrowed from `unknown`.
 *
 * Not a bare `Array.isArray(value) ? value : []`: the global `Array.isArray`
 * guard narrows to `any[]`, which would carry an unchecked `any` into every
 * `.map()` built from it. Filtering with an explicit type predicate restores
 * `string[]` instead, and silently drops anything that is not a string
 * rather than writing a malformed id into a join table.
 */
function stringsOf(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  let suffix = 2;
  while (suffix < 1000) {
    const existing = await db.post.findUnique({ where: { slug }, select: { id: true } });
    if (!existing || existing.id === excludeId) return slug;
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  throw new Error(`Could not find a free slug starting from "${base}"`);
}

export type NewPostInput = { readonly title: string };
export type CreatedPost = { readonly id: string; readonly slug: string };

/** A fresh, unpublished post — the slug is suggested from the title and made unique. */
export async function createPost(input: NewPostInput): Promise<Result<CreatedPost>> {
  const title = input.title.trim();
  if (!title) return fail("Give the post a title first.");

  const slug = await uniqueSlug(slugify(title) || "post");

  const row = await db.post.create({
    data: { title: title.slice(0, 200), slug, body: EMPTY_BODY },
    select: { id: true, slug: true },
  });

  return ok(row);
}

export type UpdatePostInput = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly excerpt: string | null;
  readonly coverId: string | null;
  /** The Tiptap document — validated by the client editor, not re-parsed here. */
  readonly body: unknown;
  readonly categoryIds: readonly string[];
  readonly tagIds: readonly string[];
  readonly authorId: string | null;
  readonly bylineName: string | null;
  readonly bylineRole: string | null;
  readonly status: PostStatus;
  /** Required when `status` is `SCHEDULED`; ignored otherwise (see below). */
  readonly publishedAt: Date | null;
  /** Who did it, for `PostRevision.createdById`. Null for a system actor. */
  readonly actorId: string | null;
};

export type SavedPost = { readonly id: string; readonly slug: string };

/** The shape written into `PostRevision.snapshot` — "what was live from this point". */
type PostSnapshot = {
  readonly title: string;
  readonly slug: string;
  readonly excerpt: string | null;
  readonly coverId: string | null;
  readonly body: unknown;
  readonly readingMins: number;
  readonly categoryIds: readonly string[];
  readonly tagIds: readonly string[];
  readonly authorId: string | null;
  readonly bylineName: string | null;
  readonly bylineRole: string | null;
};

/**
 * The one save the editor has — title, slug, excerpt, cover, body, taxonomy,
 * byline and status, all together.
 *
 * **Publishing is not a separate action here.** Unlike a `Page`, a `Post` has
 * no draft columns to stage behind a second click: the row *is* the draft and
 * the row *is* what the public site reads once `status` says so. So this one
 * function carries the whole rule docs/04 section 7 and this stage's own brief
 * describe: whenever the save leaves `status` at `PUBLISHED` — whether that is
 * a first publish or the tenth edit of a post already live — a `PostRevision`
 * is snapshotted and `publishContent` is called, exactly the "revision = what
 * is live from this point" semantics `publishPage` established for pages.
 *
 * One addition beyond that brief, worth being explicit about: a save that
 * moves a post **away** from `PUBLISHED` (to `DRAFT` or `ARCHIVED`) still calls
 * `publishContent` — with no new revision — because something public *did*
 * just change: a page a visitor could read now answers 404. That is exactly
 * `unpublishPage`'s own rule for pages, carried over rather than reinvented.
 * A save that enters or stays in `DRAFT`/`SCHEDULED` without ever having been
 * published does neither, because nothing public has changed either way.
 *
 * A slug change on a post the public site could already reach also leaves a
 * `Redirect` row behind, the same rule and the same transaction-pairing
 * `updatePageSettings` (`pages.ts`) uses for a page: docs/08 section B4 does
 * not carve posts out of "auto-created when a published slug changes", so
 * this does not either. Keyed on `wasPublished`, not `isNowPublished`: the
 * redirect is for whoever already had the old address bookmarked or indexed,
 * which only ever happened if the post was already live.
 */
export async function updatePost(input: UpdatePostInput): Promise<Result<SavedPost>> {
  const current = await db.post.findUnique({
    where: { id: input.id },
    select: { slug: true, status: true, publishedAt: true },
  });
  if (!current) return fail("That post no longer exists.");

  const slug = input.slug.trim();
  const slugChanged = slug !== current.slug;
  if (slugChanged) {
    const available = await slugAvailableFor(slug, input.id);
    if (!available) return fail(`"/${slug}" is already in use by another post.`);
  }

  if (input.status === "SCHEDULED" && !input.publishedAt) {
    return fail("Pick a date to schedule this post for.", { publishedAt: ["Required"] });
  }

  const readingMins = readingMinutesOf(input.body);

  const wasPublished = current.status === "PUBLISHED";
  const isNowPublished = input.status === "PUBLISHED";
  // A scheduled post whose time has come is on the site like any other.
  const wasPublic = wasPublished || isDue(current);
  const isPublic = isNowPublished || isDue(input);

  // `PUBLISHED` only takes "now" the moment it is *entered* — the one thing
  // that is genuinely a fresh publish. A page has a separate Publish button
  // for that moment and a Content tab's autosave for everything else, so
  // resetting `publishedAt` only on the button click is automatic; a post has
  // no such split (this one save *is* both), so doing the same thing
  // unconditionally here would reset an already-published post's date on
  // every later typo fix — reordering it to the top of the blog's
  // reverse-chronological list and rewriting its sitemap date for an edit
  // nobody would call "publishing it again."
  const publishedAt =
    isNowPublished && !wasPublished
      ? new Date()
      : input.status === "SCHEDULED"
        ? input.publishedAt
        : input.status === "DRAFT"
          ? null
          : current.publishedAt; // Staying PUBLISHED, or ARCHIVED, keeps whatever it last had.

  await db.$transaction(async (tx) => {
    await tx.post.update({
      where: { id: input.id },
      data: {
        title: input.title.trim().slice(0, 200),
        slug,
        excerpt: input.excerpt,
        coverId: input.coverId,
        body: input.body as Prisma.InputJsonValue,
        readingMins,
        status: input.status,
        publishedAt,
        authorId: input.authorId,
        bylineName: input.bylineName,
        bylineRole: input.bylineRole,
      },
    });

    // A redirect away from the address now in use would hide the post, and
    // moving a post back would send visitors round in a circle.
    if (slugChanged || (isPublic && !wasPublic)) {
      await tx.redirect.updateMany({
        where: { fromPath: `/blog/${slug}` },
        data: { isActive: false },
      });
    }

    if (slugChanged && wasPublic) {
      await tx.redirect.upsert({
        where: { fromPath: `/blog/${current.slug}` },
        create: { fromPath: `/blog/${current.slug}`, toPath: `/blog/${slug}` },
        update: { toPath: `/blog/${slug}`, isActive: true },
      });
    }

    // Delete-and-recreate, the same rule `page-sections.ts` uses for a page's
    // sections: a post has at most a few dozen categories and tags between
    // them, so there is nothing to save by diffing, and "replace with what the
    // editor is looking at" cannot drift from what the screen shows.
    await tx.postCategoryOnPost.deleteMany({ where: { postId: input.id } });
    if (input.categoryIds.length > 0) {
      await tx.postCategoryOnPost.createMany({
        data: input.categoryIds.map((categoryId) => ({ postId: input.id, categoryId })),
      });
    }

    await tx.postTagOnPost.deleteMany({ where: { postId: input.id } });
    if (input.tagIds.length > 0) {
      await tx.postTagOnPost.createMany({
        data: input.tagIds.map((tagId) => ({ postId: input.id, tagId })),
      });
    }

    if (isNowPublished) {
      const snapshot: PostSnapshot = {
        title: input.title.trim().slice(0, 200),
        slug,
        excerpt: input.excerpt,
        coverId: input.coverId,
        body: input.body,
        readingMins,
        categoryIds: input.categoryIds,
        tagIds: input.tagIds,
        authorId: input.authorId,
        bylineName: input.bylineName,
        bylineRole: input.bylineRole,
      };

      await tx.postRevision.create({
        data: {
          postId: input.id,
          snapshot: snapshot as unknown as Prisma.InputJsonValue,
          createdById: input.actorId,
        },
      });
    }
  });

  if (isPublic || wasPublic) await publishContent(["posts"]);
  // The IndexNow ping, like `publishedAt`'s own reset above, fires only on
  // the transition into PUBLISHED (D-111's "a fresh publish") — not on every
  // later edit of a post that was already live.
  if (isNowPublished && !wasPublished) pingIndexNow(`/blog/${slug}`);

  return ok({ id: input.id, slug });
}

/** Whether a scheduled post's moment has passed, which is when the site shows it. */
function isDue(post: { readonly status: string; readonly publishedAt: Date | null }): boolean {
  return (
    post.status === "SCHEDULED" &&
    post.publishedAt !== null &&
    post.publishedAt.getTime() <= Date.now()
  );
}

async function slugAvailableFor(slug: string, excludeId: string): Promise<boolean> {
  const existing = await db.post.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === excludeId;
}

export type DeletedPost = { readonly id: string; readonly title: string };

export async function deletePost(id: string): Promise<Result<DeletedPost>> {
  const post = await db.post.findUnique({ where: { id }, select: { id: true, title: true } });
  if (!post) return fail("That post no longer exists.");

  await db.post.delete({ where: { id } });
  await publishContent(["posts"]);

  return ok({ id: post.id, title: post.title });
}

export type RestoredPostRevision = { readonly id: string; readonly published: boolean };

/**
 * Restore a revision's content fields back onto the live post.
 *
 * **Not a plain copy of `restoreRevision` in `pages.ts`, and deliberately
 * so.** That version is safe to call "does not publish" because a page keeps
 * its draft in `PageSection` rows, entirely separate from whatever
 * `publishedRevision` the public site is reading — restoring touches only
 * the draft. A post has no such split: `body` and the rest of the content
 * columns on the live `Post` row *are* what `loadPostBySlug` reads, with no
 * staging in between. Writing a restored snapshot onto that row while the
 * post is `PUBLISHED` and calling it "not published" would be true only by
 * accident, until the next unrelated save of any other published post
 * happens to bump the same `"posts"` cache tag and the reverted content
 * leaks out with nothing having asked for it — the exact failure shape
 * D-108 named for pages, reachable here a different way.
 *
 * So: restoring a post that is currently `PUBLISHED` snapshots the restored
 * content as a new revision and calls `publishContent` immediately, the same
 * "revision = what is live from this point" rule `updatePost` already
 * applies to an ordinary save — because for a post, restoring *is* a save.
 * Restoring a `DRAFT`/`SCHEDULED`/`ARCHIVED` post does neither: nothing
 * public was reading that row to begin with.
 *
 * `slug`, `status` and `publishedAt` are left alone either way — those are
 * workflow, not content, and restoring them from a past revision would
 * silently unpublish or re-address a post the editor only meant to look back
 * at.
 */
export async function restorePostRevision(
  postId: string,
  revisionId: string,
  actorId: string | null,
): Promise<Result<RestoredPostRevision>> {
  const [current, revision] = await Promise.all([
    db.post.findUnique({
      where: { id: postId },
      select: { status: true, slug: true, publishedAt: true },
    }),
    db.postRevision.findUnique({
      where: { id: revisionId },
      select: { postId: true, snapshot: true },
    }),
  ]);
  if (!current) return fail("That post no longer exists.");
  if (!revision || revision.postId !== postId) return fail("That revision no longer exists.");

  const snapshot = revision.snapshot as Partial<PostSnapshot> | null;
  if (!snapshot) return fail("That revision has no usable content.");

  const title = typeof snapshot.title === "string" ? snapshot.title : undefined;
  const excerpt = snapshot.excerpt ?? null;
  const coverId = snapshot.coverId ?? null;
  const body = snapshot.body ?? EMPTY_BODY;
  const readingMins = readingMinutesOf(body);
  const categoryIds = stringsOf(snapshot.categoryIds);
  const tagIds = stringsOf(snapshot.tagIds);
  const authorId = snapshot.authorId ?? null;
  const bylineName = snapshot.bylineName ?? null;
  const bylineRole = snapshot.bylineRole ?? null;

  const isPublished = current.status === "PUBLISHED" || isDue(current);

  await db.$transaction(async (tx) => {
    await tx.post.update({
      where: { id: postId },
      data: {
        ...(title !== undefined ? { title } : {}),
        excerpt,
        coverId,
        body,
        readingMins,
        authorId,
        bylineName,
        bylineRole,
      },
    });

    await tx.postCategoryOnPost.deleteMany({ where: { postId } });
    if (categoryIds.length > 0) {
      await tx.postCategoryOnPost.createMany({
        data: categoryIds.map((categoryId) => ({ postId, categoryId })),
      });
    }

    await tx.postTagOnPost.deleteMany({ where: { postId } });
    if (tagIds.length > 0) {
      await tx.postTagOnPost.createMany({ data: tagIds.map((tagId) => ({ postId, tagId })) });
    }

    if (isPublished) {
      const restoredSnapshot: PostSnapshot = {
        title: title ?? "",
        slug: current.slug,
        excerpt,
        coverId,
        body,
        readingMins,
        categoryIds,
        tagIds,
        authorId,
        bylineName,
        bylineRole,
      };
      await tx.postRevision.create({
        data: {
          postId,
          snapshot: restoredSnapshot as unknown as Prisma.InputJsonValue,
          createdById: actorId,
        },
      });
    }
  });

  if (isPublished) await publishContent(["posts"]);

  return ok({ id: postId, published: isPublished });
}

/* ── the SEO tab (same shape as pages' `updatePageSeo`) ───────────────────── */

export type PostSeoInput = {
  readonly postId: string;
  readonly metaTitle: string | null;
  readonly metaDescription: string | null;
  readonly focusKeyword: string | null;
  readonly canonicalUrl: string | null;
  readonly robotsIndex: boolean;
  readonly robotsFollow: boolean;
  readonly ogTitle: string | null;
  readonly ogDescription: string | null;
  readonly ogImageId: string | null;
  readonly twitterCard: string;
  readonly schemaType: string | null;
};

export type SavedPostSeo = { readonly postId: string };

/** `schemaExtra` is left out of `data` on purpose — see `updatePageSeo`'s own
    comment in `pages.ts`; the reasoning is identical. */
export async function updatePostSeo(input: PostSeoInput): Promise<Result<SavedPostSeo>> {
  const post = await db.post.findUnique({ where: { id: input.postId }, select: { id: true } });
  if (!post) return fail("That post no longer exists.");

  const data = {
    metaTitle: input.metaTitle,
    metaDescription: input.metaDescription,
    focusKeyword: input.focusKeyword,
    canonicalUrl: input.canonicalUrl,
    robotsIndex: input.robotsIndex,
    robotsFollow: input.robotsFollow,
    ogTitle: input.ogTitle,
    ogDescription: input.ogDescription,
    ogImageId: input.ogImageId,
    twitterCard: input.twitterCard,
    schemaType: input.schemaType,
  };

  await db.seoMeta.upsert({
    where: { postId: input.postId },
    create: { postId: input.postId, ...data },
    update: data,
  });

  await publishContent(["posts"]);

  return ok({ postId: input.postId });
}
