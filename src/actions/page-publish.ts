"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { sanitizeUrl } from "@/lib/url";
import { createAction } from "@/server/actions/create-action";
import {
  publishPage,
  restoreRevision,
  unpublishPage,
  updatePageSeo,
  type PublishedPage,
  type RestoredRevision,
  type SavedSeo,
  type UnpublishedPage,
} from "@/server/services/pages";
import { getMedia, type MediaRow } from "@/server/repositories/media";
import { listRevisions, type RevisionRow } from "@/server/repositories/pages";
import type { FormState } from "@/actions/auth";

/**
 * Publish, unpublish, restore a revision, and the SEO tab's save — Phase 7a
 * Stage 2's own piece, split from `src/actions/pages.ts` (page-level CRUD,
 * owned by the other half of this stage) so the two pieces of work in
 * progress at once never touch the same action file.
 */
export type { FormState } from "@/actions/auth";

const idSchema = z.strictObject({ id: z.string().trim().min(1).max(30) });

/* ── publish / unpublish ──────────────────────────────────────────────── */

const publishSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  note: z.string().trim().max(160).optional(),
});

const publishAction = createAction<typeof publishSchema, PublishedPage>({
  access: "pages:publish",
  schema: publishSchema,
  audit: ({ data, input }) => ({
    action: "page.publish",
    entityType: "page",
    entityId: input.id,
    summary: input.note || `Published at ${data.publishedAt.toISOString()}`,
  }),
  handler: async ({ input, user }) =>
    await publishPage(input.id, { note: input.note, actorId: user?.id ?? null }),
});

/** Snapshot the draft, point the page at it, go live — docs/04 section 6. */
export async function publishPageAction(input: unknown): Promise<Result<PublishedPage>> {
  return await publishAction(input);
}

const unpublishAction = createAction<typeof idSchema, UnpublishedPage>({
  access: "pages:publish",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "page.unpublish",
    entityType: "page",
    entityId: data.id,
  }),
  handler: async ({ input }) => await unpublishPage(input.id),
});

/** Takes a published page back to Draft — the public route then 404s. */
export async function unpublishPageAction(input: unknown): Promise<Result<UnpublishedPage>> {
  return await unpublishAction(input);
}

/* ── revisions ─────────────────────────────────────────────────────────── */

const revisionsQuerySchema = z.strictObject({ pageId: z.string().trim().min(1).max(30) });

const listRevisionsAction = createAction<typeof revisionsQuerySchema, RevisionRow[]>({
  access: "pages:view",
  schema: revisionsQuerySchema,
  handler: async ({ input }) => await listRevisions(input.pageId),
});

/** The Revisions disclosure's own data — fetched on open, not with the page. */
export async function listPageRevisionsAction(input: unknown): Promise<Result<RevisionRow[]>> {
  return await listRevisionsAction(input);
}

const restoreSchema = z.strictObject({
  pageId: z.string().trim().min(1).max(30),
  revisionId: z.string().trim().min(1).max(30),
});

const restoreAction = createAction<typeof restoreSchema, RestoredRevision>({
  access: "pages:edit",
  schema: restoreSchema,
  audit: ({ data, input }) => ({
    action: "page.restore_revision",
    entityType: "page",
    entityId: data.id,
    summary: `from revision ${input.revisionId}`,
  }),
  handler: async ({ input }) => await restoreRevision(input.pageId, input.revisionId),
});

/** Copies a past revision's sections back into the draft. Never publishes. */
export async function restoreRevisionAction(input: unknown): Promise<Result<RestoredRevision>> {
  return await restoreAction(input);
}

/* ── the SEO tab ───────────────────────────────────────────────────────── */

function nullable(schema: z.ZodString) {
  return schema.nullable();
}

const seoSchema = z.strictObject({
  pageId: z.string().trim().min(1).max(30),
  metaTitle: nullable(z.string().trim().max(70)),
  metaDescription: nullable(z.string().trim().max(170)),
  focusKeyword: nullable(z.string().trim().max(80)),
  canonicalUrl: nullable(
    z
      .string()
      .trim()
      .max(255)
      .refine((value) => value === "" || sanitizeUrl(value) !== null, "Unsupported or unsafe URL"),
  ),
  robotsIndex: z.boolean(),
  robotsFollow: z.boolean(),
  ogTitle: nullable(z.string().trim().max(95)),
  ogDescription: nullable(z.string().trim().max(200)),
  ogImageId: nullable(z.string().trim().max(30)),
  // `summary` | `summary_large_image` — the `SeoMeta.twitterCard` column's
  // own two valid values (its default is the latter).
  twitterCard: z.enum(["summary", "summary_large_image"]),
  // Free-text-but-suggested (docs/08 B1): `SeoTab.tsx`'s datalist offers the
  // strings `src/server/seo/schema.ts` already branches on, but blank/null
  // is a real value here too — "keep today's fully-automatic type" — so this
  // is not an enum.
  schemaType: nullable(z.string().trim().max(40)),
});

const updateSeoActionInner = createAction<typeof seoSchema, SavedSeo>({
  // Gated the same as the Content and Settings tabs — docs/04 section 5 puts
  // the SEO tab inside the per-page editor, not behind the site-wide SEO
  // module's own `seo:manage` (docs/08, Phase 9), which has no per-page screen
  // yet. An Editor who can change a page's words can change how it is found.
  access: "pages:edit",
  schema: seoSchema,
  audit: ({ data }) => ({
    action: "page.seo_update",
    entityType: "page",
    entityId: data.pageId,
  }),
  handler: async ({ input }) => await updatePageSeo(input),
});

/** The SEO tab's save — live, same as the Settings tab. */
export async function updateSeoAction(input: unknown): Promise<Result<SavedSeo>> {
  return await updateSeoActionInner(input);
}

const mediaIdSchema = z.strictObject({ id: z.string().trim().min(1).max(30) });

const getMediaAction = createAction<typeof mediaIdSchema, MediaRow | null>({
  access: "signed-in",
  schema: mediaIdSchema,
  handler: async ({ input }) => await getMedia(input.id),
});

/**
 * One file, by id — so the OG image field can show what is already chosen
 * without the chosen-id fallback `ReferenceField` uses when a pick is not in
 * the current search results.
 */
export async function getMediaByIdAction(input: unknown): Promise<Result<MediaRow | null>> {
  return await getMediaAction(input);
}

/* ── FormState wrappers for the client components ─────────────────────── */

/**
 * Copied from `src/actions/pages.ts`, not imported — that file's own comment
 * on why: two small helpers are cheaper to duplicate than to add a shared
 * module two people editing at once would both need to touch.
 */
function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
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

export async function publishPageFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const note = text(form, "note");
  const result = await publishPageAction({ id: text(form, "id"), ...(note ? { note } : {}) });
  return stateFrom(
    result,
    result.ok ? "Published. Visitors see this within a few seconds." : undefined,
  );
}

export async function unpublishPageFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await unpublishPageAction({ id: text(form, "id") });
  return stateFrom(result, result.ok ? "Unpublished. The page now answers 404." : undefined);
}

export async function restoreRevisionFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await restoreRevisionAction({
    pageId: text(form, "pageId"),
    revisionId: text(form, "revisionId"),
  });
  return stateFrom(
    result,
    result.ok ? "Draft updated from that revision. Publish to make it live." : undefined,
  );
}

function optionalText(form: FormData, key: string): string | null {
  const value = text(form, key);
  return value === "" ? null : value;
}

export async function updateSeoFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await updateSeoAction({
    pageId: text(form, "pageId"),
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
