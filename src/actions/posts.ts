"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import type { Result } from "@/lib/result";
import { sanitizeUrl } from "@/lib/url";
import { createAction } from "@/server/actions/create-action";
import {
  createPost,
  deletePost,
  restorePostRevision,
  updatePost,
  updatePostSeo,
  type CreatedPost,
  type DeletedPost,
  type RestoredPostRevision,
  type SavedPost,
  type SavedPostSeo,
} from "@/server/services/posts";
import { listPostRevisions, type PostRevisionRow } from "@/server/repositories/posts";
import type { FormState } from "@/actions/auth";

/**
 * Every post-level action in one file — create, the one full-field save,
 * delete, revisions, restore, and the SEO tab. Posts have no Phase 7a-style
 * two-people split to protect, so this is `pages.ts` and `page-publish.ts`
 * combined into the one file their own split would have been if two people
 * had not been working on pages at once.
 */
export type { FormState } from "@/actions/auth";

const idSchema = z.strictObject({ id: z.string().trim().min(1).max(30) });

/* ── create ─────────────────────────────────────────────────────────────── */

const createSchema = z.strictObject({ title: z.string().trim().min(1).max(200) });

const createPostAction = createAction<typeof createSchema, CreatedPost>({
  access: "posts:create",
  schema: createSchema,
  audit: ({ data, input }) => ({
    action: "post.create",
    entityType: "post",
    entityId: data.id,
    summary: `${input.title} (/${data.slug})`,
  }),
  handler: async ({ input }) => await createPost({ title: input.title }),
});

export async function newPost(input: unknown): Promise<Result<CreatedPost>> {
  return await createPostAction(input);
}

/* ── the one full-field save ───────────────────────────────────────────────*/

const STATUSES = ["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"] as const;

function nullableString(max: number) {
  return z.string().trim().max(max).nullable();
}

const dateOrNull = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !Number.isNaN(Date.parse(value)), "Enter a valid date.")
  .transform((value) => new Date(value))
  .nullable();

const updateSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  title: z.string().trim().min(1).max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(191)
    .regex(/^[a-z0-9][a-z0-9-]*$/, "Use lower-case letters, numbers and hyphens."),
  excerpt: nullableString(300),
  coverId: z.string().trim().max(30).nullable(),
  // Re-validated loosely, not against the full Tiptap node whitelist:
  // `RichTextField` is already built from the same StarterKit configuration
  // `RichText.tsx` renders, so by construction the editor cannot author a
  // node outside it — unlike a page's sections, which accept hand-written
  // JSON from several section types and so are re-parsed in full.
  body: z.strictObject({ type: z.literal("doc"), content: z.array(z.unknown()) }),
  categoryIds: z.array(z.string().trim().min(1).max(30)).max(50),
  tagIds: z.array(z.string().trim().min(1).max(30)).max(50),
  authorId: z.string().trim().max(30).nullable(),
  bylineName: nullableString(80),
  bylineRole: nullableString(80),
  status: z.enum(STATUSES),
  publishedAt: dateOrNull,
});

const updatePostAction = createAction<typeof updateSchema, SavedPost>({
  access: "posts:edit",
  schema: updateSchema,
  audit: ({ data, input }) => ({
    action: "post.save",
    entityType: "post",
    entityId: input.id,
    summary: `${input.title} (/${data.slug}) — ${input.status}`,
  }),
  handler: async ({ input, user }) =>
    await updatePost({
      id: input.id,
      title: input.title,
      slug: input.slug,
      excerpt: input.excerpt,
      coverId: input.coverId,
      body: input.body,
      categoryIds: input.categoryIds,
      tagIds: input.tagIds,
      authorId: input.authorId,
      bylineName: input.bylineName,
      bylineRole: input.bylineRole,
      status: input.status,
      publishedAt: input.publishedAt,
      actorId: user?.id ?? null,
    }),
});

/** The editor's one save — covers a draft edit and a publish alike. */
export async function savePost(input: unknown): Promise<Result<SavedPost>> {
  return await updatePostAction(input);
}

/* ── delete ─────────────────────────────────────────────────────────────── */

const deletePostAction = createAction<typeof idSchema, DeletedPost>({
  access: "posts:delete",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "post.delete",
    entityType: "post",
    entityId: data.id,
    summary: data.title,
  }),
  handler: async ({ input }) => await deletePost(input.id),
});

export async function removePost(input: unknown): Promise<Result<DeletedPost>> {
  return await deletePostAction(input);
}

/* ── revisions ──────────────────────────────────────────────────────────── */

const revisionsQuerySchema = z.strictObject({ postId: z.string().trim().min(1).max(30) });

const listRevisionsAction = createAction<typeof revisionsQuerySchema, PostRevisionRow[]>({
  access: "posts:view",
  schema: revisionsQuerySchema,
  handler: async ({ input }) => await listPostRevisions(input.postId),
});

export async function listPostRevisionsAction(input: unknown): Promise<Result<PostRevisionRow[]>> {
  return await listRevisionsAction(input);
}

const restoreSchema = z.strictObject({
  postId: z.string().trim().min(1).max(30),
  revisionId: z.string().trim().min(1).max(30),
});

const restoreAction = createAction<typeof restoreSchema, RestoredPostRevision>({
  access: "posts:edit",
  schema: restoreSchema,
  audit: ({ data, input }) => ({
    action: "post.restore_revision",
    entityType: "post",
    entityId: data.id,
    summary: `from revision ${input.revisionId}`,
  }),
  handler: async ({ input, user }) =>
    await restorePostRevision(input.postId, input.revisionId, user?.id ?? null),
});

export async function restorePostRevisionAction(
  input: unknown,
): Promise<Result<RestoredPostRevision>> {
  return await restoreAction(input);
}

/* ── the SEO tab ────────────────────────────────────────────────────────── */

const seoSchema = z.strictObject({
  postId: z.string().trim().min(1).max(30),
  metaTitle: nullableString(70),
  metaDescription: nullableString(170),
  focusKeyword: nullableString(80),
  canonicalUrl: z
    .string()
    .trim()
    .max(255)
    .nullable()
    .refine(
      (value) => value === null || value === "" || sanitizeUrl(value) !== null,
      "Unsupported or unsafe URL",
    ),
  robotsIndex: z.boolean(),
  robotsFollow: z.boolean(),
  ogTitle: nullableString(95),
  ogDescription: nullableString(200),
  ogImageId: z.string().trim().max(30).nullable(),
  // Same two fields and the same reasoning as `page-publish.ts`'s own
  // `seoSchema` — see that file's comment.
  twitterCard: z.enum(["summary", "summary_large_image"]),
  schemaType: nullableString(40),
});

const updateSeoActionInner = createAction<typeof seoSchema, SavedPostSeo>({
  access: "posts:edit",
  schema: seoSchema,
  audit: ({ data }) => ({
    action: "post.seo_update",
    entityType: "post",
    entityId: data.postId,
  }),
  handler: async ({ input }) => await updatePostSeo(input),
});

export async function updatePostSeoAction(input: unknown): Promise<Result<SavedPostSeo>> {
  return await updateSeoActionInner(input);
}

/* ── FormState wrappers for the client components ─────────────────────── */

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function optionalText(form: FormData, key: string): string | null {
  const value = text(form, key);
  return value === "" ? null : value;
}

function stateFrom(result: Result<unknown>, notice?: string): FormState {
  if (!result.ok) {
    return {
      error: result.error,
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }
  return notice ? { notice } : null;
}

export async function newPostFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  const result = await newPost({ title: text(form, "title") });
  if (!result.ok) return stateFrom(result);
  redirect(`/admin/posts/${result.data.id}`);
}

export async function savePostFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  let body: unknown = { type: "doc", content: [] };
  try {
    body = JSON.parse(text(form, "body") || "{}");
  } catch {
    return { error: "The post body could not be read. Reload the page and try again." };
  }

  const result = await savePost({
    id: text(form, "id"),
    title: text(form, "title"),
    slug: text(form, "slug"),
    excerpt: optionalText(form, "excerpt"),
    coverId: optionalText(form, "coverId"),
    body,
    categoryIds: form.getAll("categoryIds").filter((value) => typeof value === "string"),
    tagIds: form.getAll("tagIds").filter((value) => typeof value === "string"),
    authorId: optionalText(form, "authorId"),
    bylineName: optionalText(form, "bylineName"),
    bylineRole: optionalText(form, "bylineRole"),
    status: text(form, "status") || "DRAFT",
    publishedAt: optionalText(form, "publishedAt"),
  });

  return stateFrom(result, result.ok ? "Saved." : undefined);
}

export async function deletePostFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await removePost({ id: text(form, "id") });
  return stateFrom(result, result.ok ? `"${result.data.title}" was deleted.` : undefined);
}

export async function restorePostRevisionFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await restorePostRevisionAction({
    postId: text(form, "postId"),
    revisionId: text(form, "revisionId"),
  });
  return stateFrom(
    result,
    result.ok
      ? result.data.published
        ? "Restored and live — this post is Published, so visitors see it now."
        : "Content updated from that revision. Nothing is live until this post is Published."
      : undefined,
  );
}

export async function updatePostSeoFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await updatePostSeoAction({
    postId: text(form, "postId"),
    metaTitle: optionalText(form, "metaTitle"),
    metaDescription: optionalText(form, "metaDescription"),
    focusKeyword: optionalText(form, "focusKeyword"),
    canonicalUrl: optionalText(form, "canonicalUrl"),
    robotsIndex: form.get("robotsIndex") === "on",
    robotsFollow: form.get("robotsFollow") === "on",
    ogTitle: optionalText(form, "ogTitle"),
    ogDescription: optionalText(form, "ogDescription"),
    ogImageId: optionalText(form, "ogImageId"),
    twitterCard: text(form, "twitterCard") || "summary_large_image",
    schemaType: optionalText(form, "schemaType"),
  });
  return stateFrom(result, result.ok ? "SEO saved." : undefined);
}
