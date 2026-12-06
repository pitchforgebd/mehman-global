import "server-only";

import { db } from "@/server/db";
import type { Paged } from "@/server/repositories/audit";
import type { PostStatus, Prisma } from "@/generated/prisma/client";

/**
 * Posts, as the editor and the posts list read them — Phase 7b Stage 1,
 * mirroring `src/server/repositories/pages.ts`'s own shape: explicit row
 * types, no `"use cache"` (this is per-request, signed-in reading), pagination
 * as a total plus a page.
 */
export type PostRow = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly status: PostStatus;
  readonly publishedAt: Date | null;
  readonly updatedAt: Date;
  readonly readingMins: number;
  readonly author: { readonly id: string; readonly name: string } | null;
  readonly categories: ReadonlyArray<{ readonly id: string; readonly name: string }>;
};

export type PostQuery = {
  readonly page: number;
  readonly perPage: number;
  /** Matches the title. */
  readonly q?: string | undefined;
  readonly status?: PostStatus | undefined;
  readonly categoryId?: string | undefined;
  readonly tagId?: string | undefined;
};

// `Post.authorId` is a plain column, not a relation (`prisma/schema.prisma`'s
// own comment: "a post outlives an account"), so the author's name cannot be
// `include`d — it is looked up separately, the same way `listPostRevisions`
// below already looks up `createdById`'s name.
const LIST_SELECT = {
  id: true,
  title: true,
  slug: true,
  status: true,
  publishedAt: true,
  updatedAt: true,
  readingMins: true,
  authorId: true,
  categories: { select: { category: { select: { id: true, name: true } } } },
} satisfies Prisma.PostSelect;

type ListedPost = Prisma.PostGetPayload<{ select: typeof LIST_SELECT }>;

/** Names for a list of account ids, one query rather than N — shared by the posts list and revisions. */
async function namesOf(ids: readonly (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (unique.length === 0) return new Map();

  const users = await db.user.findMany({
    where: { id: { in: unique } },
    select: { id: true, name: true },
  });
  return new Map(users.map((user) => [user.id, user.name]));
}

function rowFrom(post: ListedPost, names: Map<string, string>): PostRow {
  const authorName = post.authorId ? names.get(post.authorId) : undefined;
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    status: post.status,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    readingMins: post.readingMins,
    author: post.authorId && authorName ? { id: post.authorId, name: authorName } : null,
    categories: post.categories.map((link) => ({
      id: link.category.id,
      name: link.category.name,
    })),
  };
}

function whereFrom(query: PostQuery): Prisma.PostWhereInput {
  const clauses: Prisma.PostWhereInput[] = [];

  if (query.q) clauses.push({ title: { contains: query.q } });
  if (query.status) clauses.push({ status: query.status });
  if (query.categoryId) clauses.push({ categories: { some: { categoryId: query.categoryId } } });
  if (query.tagId) clauses.push({ tags: { some: { tagId: query.tagId } } });

  return clauses.length > 0 ? { AND: clauses } : {};
}

export async function listPosts(query: PostQuery): Promise<Paged<PostRow>> {
  const where = whereFrom(query);
  const page = Math.max(1, query.page);
  const perPage = Math.min(100, Math.max(1, query.perPage));

  const [rows, total] = await Promise.all([
    db.post.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
      select: LIST_SELECT,
    }),
    db.post.count({ where }),
  ]);
  const names = await namesOf(rows.map((row) => row.authorId));

  return {
    rows: rows.map((row) => rowFrom(row, names)),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

/** The SEO tab's own row shape — same fields as `pages.ts`'s `SeoRow`, kept local on purpose. */
export type PostSeoRow = {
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
  readonly schemaExtra: Prisma.JsonValue | null;
};

export type PostDetail = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly excerpt: string | null;
  readonly coverId: string | null;
  /** The Tiptap document, as stored — `RichTextField` narrows it on the way in. */
  readonly body: unknown;
  readonly readingMins: number;
  readonly status: PostStatus;
  readonly publishedAt: Date | null;
  readonly authorId: string | null;
  readonly bylineName: string | null;
  readonly bylineRole: string | null;
  readonly categoryIds: readonly string[];
  readonly tagIds: readonly string[];
  readonly seo: PostSeoRow | null;
  readonly revisionCount: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
};

export async function getPostDetail(id: string): Promise<PostDetail | null> {
  const post = await db.post.findUnique({
    where: { id },
    include: {
      categories: { select: { categoryId: true } },
      tags: { select: { tagId: true } },
      seo: true,
      _count: { select: { revisions: true } },
    },
  });
  if (!post) return null;

  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    coverId: post.coverId,
    body: post.body,
    readingMins: post.readingMins,
    status: post.status,
    publishedAt: post.publishedAt,
    authorId: post.authorId,
    bylineName: post.bylineName,
    bylineRole: post.bylineRole,
    categoryIds: post.categories.map((link) => link.categoryId),
    tagIds: post.tags.map((link) => link.tagId),
    seo: post.seo
      ? {
          metaTitle: post.seo.metaTitle,
          metaDescription: post.seo.metaDescription,
          focusKeyword: post.seo.focusKeyword,
          canonicalUrl: post.seo.canonicalUrl,
          robotsIndex: post.seo.robotsIndex,
          robotsFollow: post.seo.robotsFollow,
          ogTitle: post.seo.ogTitle,
          ogDescription: post.seo.ogDescription,
          ogImageId: post.seo.ogImageId,
          twitterCard: post.seo.twitterCard,
          schemaType: post.seo.schemaType,
          schemaExtra: post.seo.schemaExtra,
        }
      : null,
    revisionCount: post._count.revisions,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

export async function slugAvailable(slug: string, excludeId?: string): Promise<boolean> {
  const existing = await db.post.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === excludeId;
}

export type PostRevisionRow = {
  readonly id: string;
  readonly createdAt: Date;
  readonly createdBy: { readonly id: string; readonly name: string } | null;
};

export async function listPostRevisions(postId: string): Promise<PostRevisionRow[]> {
  const rows = await db.postRevision.findMany({
    where: { postId },
    orderBy: { createdAt: "desc" },
    select: { id: true, createdAt: true, createdById: true },
  });
  const names = await namesOf(rows.map((row) => row.createdById));

  return rows.map((row) => {
    const name = row.createdById ? names.get(row.createdById) : undefined;
    return {
      id: row.id,
      createdAt: row.createdAt,
      createdBy: row.createdById && name ? { id: row.createdById, name } : null,
    };
  });
}

/* ── small lookups for the editor's selects ─────────────────────────────── */

export type CategoryOption = {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  readonly sortOrder: number;
  readonly postCount: number;
};

/**
 * Every category, with how many posts use it — the editor's checkbox list
 * and the categories admin list, which is why `description`/`sortOrder` are
 * carried too: the categories screen edits a row from exactly this list,
 * with no second fetch.
 */
export async function listPostCategories(): Promise<CategoryOption[]> {
  const rows = await db.postCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      sortOrder: true,
      _count: { select: { posts: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    sortOrder: row.sortOrder,
    postCount: row._count.posts,
  }));
}

export type TagOption = {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly postCount: number;
};

/** Every tag, with how many posts use it — the tags list and the editor's checkboxes. */
export async function listPostTags(): Promise<TagOption[]> {
  const rows = await db.postTag.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true, _count: { select: { posts: true } } },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    postCount: row._count.posts,
  }));
}

export type AuthorOption = { readonly id: string; readonly name: string };

/** Active accounts, for the author `<select>` — a byline is content (D-094), this is who wrote it. */
export async function listAuthorOptions(): Promise<AuthorOption[]> {
  const rows = await db.user.findMany({
    where: { status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return rows;
}
