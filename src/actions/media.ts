"use server";

import { z } from "zod";

import { createAction } from "@/server/actions/create-action";
import { getMedia, type MediaRow } from "@/server/repositories/media";
import {
  PDF_MAX_BYTES,
  SOURCE_MAX_BYTES,
  SOURCE_MAX_DIMENSION,
  SVG_MAX_BYTES,
  VARIANT_MAX_WIDTH,
  deleteMedia,
  updateMediaMeta,
  uploadDocument,
  uploadImage,
  uploadSvg,
  type DeletedMedia,
  type StoredMedia,
} from "@/server/services/media";
import type { Result } from "@/lib/result";

/**
 * The media library's Server Actions — docs/06 section 5, docs/11 section 2.
 *
 * Every one goes through `createAction`, so auth, permission, validation,
 * audit and the typed result happen once in one place rather than five times
 * here. The three upload permissions are separate actions rather than one
 * action with a `kind` field, and that is the point of them: an account with
 * `media:upload` and not `media:upload_svg` must not be able to store an SVG
 * by changing a string in the request, which is exactly what a single action
 * branching on its input would allow (docs/11 section 3).
 *
 * The bodies arrive as `Blob`s, which React sends as multipart parts rather
 * than inside the JSON payload — the alternative, base64 in a string field,
 * costs a third more bytes on an upload from a phone on a Bangladeshi mobile
 * network and has to be decoded into memory twice.
 *
 * Each action is an exported `async function` wrapping a module-level
 * `createAction` result, rather than `export const upload = createAction(…)`.
 * A `"use server"` module may only export async functions and that is checked
 * by the compiler, which cannot see inside a call expression. Keeping the
 * config at module scope still means `createAction`'s strict-schema assertion
 * runs at module load, so a loose schema fails the build.
 */

/* ── shared field shapes ────────────────────────────────────────────────── */

function blobUpTo(maxBytes: number, label: string) {
  return z
    .instanceof(Blob)
    .refine((blob) => blob.size > 0, `${label} arrived empty.`)
    .refine(
      (blob) => blob.size <= maxBytes,
      `${label} must be ${Math.round(maxBytes / (1024 * 1024))} MB or smaller.`,
    );
}

const folder = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{0,59}$/, "Use lower-case letters, numbers and hyphens.");

const alt = z.string().trim().max(200);
const caption = z.string().trim().max(300);
const originalName = z.string().trim().min(1).max(191);

/**
 * The blur placeholder, as strictly as a string that ends up in markup needs.
 *
 * `next/image` renders `blurDataURL` into an inline `background-image`, so an
 * unvalidated value here would be a CSS injection on every page the image
 * appears on. A data URL of one of three image types, base64 only, and short:
 * 24 pixels wide is never more than a kilobyte or two.
 */
const blurDataUrl = z
  .string()
  .max(8000)
  .regex(/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/, "is not an image data URL");

const variant = z.strictObject({
  width: z.number().int().min(1).max(VARIANT_MAX_WIDTH),
  height: z.number().int().min(1).max(SOURCE_MAX_DIMENSION),
  body: blobUpTo(SOURCE_MAX_BYTES, "A resized image"),
});

async function bytesOf(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

/* ── reading one row ────────────────────────────────────────────────────── */

const idSchema = z.strictObject({ id: z.string().min(1).max(30) });

/**
 * `TData` is given explicitly on every one of these.
 *
 * `createAction`'s handler may return either a `Result<TData>` or a bare
 * `TData`, which is what lets a service own its own error messages — and
 * leaves `TData` unsolvable by inference, because `Result<T> | T` matches both
 * ways round. Naming it is one word per action and the alternative is
 * `Result<unknown>` reaching the forms.
 */
const detailAction = createAction<typeof idSchema, MediaRow | null>({
  access: "media:view",
  schema: idSchema,
  handler: async ({ input }) => await getMedia(input.id),
});

/**
 * One row, for the detail panel.
 *
 * The grid already has every row it shows, so this is not how the panel is
 * normally filled. It is how the panel is filled straight after an upload,
 * when the browser holds an id and nothing else and the editor is about to be
 * asked for alt text (docs/11 section 2 step 6) — without it that step would
 * cost a full page reload and lose the rest of the queue's progress.
 */
export async function loadMedia(input: unknown): Promise<Result<MediaRow | null>> {
  return await detailAction(input);
}

/* ── uploads ────────────────────────────────────────────────────────────── */

const imageSchema = z.strictObject({
  originalName,
  sourceBytes: z.number().int().min(1).max(SOURCE_MAX_BYTES),
  width: z.number().int().min(1).max(SOURCE_MAX_DIMENSION),
  height: z.number().int().min(1).max(SOURCE_MAX_DIMENSION),
  // Four rungs plus the single-variant case for an image smaller than the
  // first rung; more than that is not something the pipeline produces.
  variants: z.array(variant).min(1).max(5),
  blurDataUrl: blurDataUrl.optional(),
  alt: alt.optional(),
  caption: caption.optional(),
  folder: folder.optional(),
});

const imageAction = createAction<typeof imageSchema, StoredMedia>({
  access: "media:upload",
  schema: imageSchema,
  audit: ({ input, data }) => ({
    action: "media.upload",
    entityType: "media",
    entityId: data.id,
    // The reuse is recorded, because otherwise the log shows an upload that
    // wrote no files and the next person reads that as a bug.
    summary: data.reused
      ? `${input.originalName} matched an existing file and was reused`
      : `${input.originalName} (${input.width}×${input.height}, ${input.variants.length} widths)`,
  }),
  handler: async ({ input, user }) => {
    const variants = await Promise.all(
      input.variants.map(async (entry) => ({
        width: entry.width,
        height: entry.height,
        bytes: await bytesOf(entry.body),
      })),
    );

    return await uploadImage({
      originalName: input.originalName,
      sourceBytes: input.sourceBytes,
      width: input.width,
      height: input.height,
      variants,
      ...(input.blurDataUrl ? { blurDataUrl: input.blurDataUrl } : {}),
      ...(input.alt ? { alt: input.alt } : {}),
      ...(input.caption ? { caption: input.caption } : {}),
      ...(input.folder ? { folder: input.folder } : {}),
      uploadedById: user?.id ?? null,
    });
  },
});

/** Store the WebP (or JPEG) variants the browser produced — docs/11 section 2. */
export async function uploadImageMedia(input: unknown): Promise<Result<StoredMedia>> {
  return await imageAction(input);
}

const svgSchema = z.strictObject({
  originalName,
  body: blobUpTo(SVG_MAX_BYTES, "That SVG"),
  alt: alt.optional(),
  caption: caption.optional(),
  folder: folder.optional(),
});

const svgAction = createAction<typeof svgSchema, StoredMedia>({
  access: "media:upload_svg",
  schema: svgSchema,
  audit: ({ input, data }) => ({
    action: "media.upload_svg",
    entityType: "media",
    entityId: data.id,
    summary: data.reused ? `${input.originalName} reused` : input.originalName,
  }),
  handler: async ({ input, user }) =>
    await uploadSvg({
      originalName: input.originalName,
      bytes: await bytesOf(input.body),
      ...(input.alt ? { alt: input.alt } : {}),
      ...(input.caption ? { caption: input.caption } : {}),
      ...(input.folder ? { folder: input.folder } : {}),
      uploadedById: user?.id ?? null,
    }),
});

/**
 * Store an SVG, behind its own permission — docs/11 section 3.
 *
 * Separate from the image upload because an SVG is a script-capable document
 * and a WebP is not. The content checks run in the service either way; the
 * permission is what decides whether anyone may try.
 */
export async function uploadSvgMedia(input: unknown): Promise<Result<StoredMedia>> {
  return await svgAction(input);
}

const documentSchema = z.strictObject({
  originalName,
  body: blobUpTo(PDF_MAX_BYTES, "That PDF"),
  caption: caption.optional(),
  folder: folder.optional(),
});

const documentAction = createAction<typeof documentSchema, StoredMedia>({
  access: "media:upload",
  schema: documentSchema,
  audit: ({ input, data }) => ({
    action: "media.upload_document",
    entityType: "media",
    entityId: data.id,
    summary: data.reused ? `${input.originalName} reused` : input.originalName,
  }),
  handler: async ({ input, user }) =>
    await uploadDocument({
      originalName: input.originalName,
      bytes: await bytesOf(input.body),
      ...(input.caption ? { caption: input.caption } : {}),
      ...(input.folder ? { folder: input.folder } : {}),
      uploadedById: user?.id ?? null,
    }),
});

/** Store a PDF as it is — the company profile and the certificates. */
export async function uploadDocumentMedia(input: unknown): Promise<Result<StoredMedia>> {
  return await documentAction(input);
}

/* ── editing and removing ───────────────────────────────────────────────── */

const metaSchema = z.strictObject({
  id: z.string().min(1).max(30),
  // Present and empty clears the field; absent leaves it alone.
  alt: alt.optional(),
  caption: caption.optional(),
  folder: folder.optional(),
});

const metaAction = createAction<typeof metaSchema, { id: string }>({
  // Not a permission of its own. Alt text is the thing that makes an upload
  // usable (docs/11 section 2 step 6), so whoever may upload must be able to
  // finish the job; a separate `media:edit` would mostly be a way to grant
  // half of it by accident.
  access: "media:upload",
  schema: metaSchema,
  audit: ({ input }) => ({
    action: "media.update",
    entityType: "media",
    entityId: input.id,
    summary: Object.keys(input)
      .filter((key) => key !== "id")
      .join(", "),
  }),
  handler: async ({ input }) =>
    await updateMediaMeta({
      id: input.id,
      ...(input.alt === undefined ? {} : { alt: input.alt }),
      ...(input.caption === undefined ? {} : { caption: input.caption }),
      ...(input.folder === undefined ? {} : { folder: input.folder }),
    }),
});

/** Alt, caption and folder — docs/06 section 3, the detail drawer. */
export async function saveMediaMeta(input: unknown): Promise<Result<{ id: string }>> {
  return await metaAction(input);
}

const deleteSchema = z.strictObject({
  id: z.string().min(1).max(30),
  /** Delete although a post still uses it as a cover (docs/06 section 3). */
  force: z.boolean().default(false),
});

const deleteAction = createAction<typeof deleteSchema, DeletedMedia>({
  access: "media:delete",
  schema: deleteSchema,
  audit: ({ input, data }) => ({
    action: "media.delete",
    entityType: "media",
    entityId: input.id,
    summary: `${data.originalName} (${data.filesRemoved} file${data.filesRemoved === 1 ? "" : "s"} removed)`,
  }),
  handler: async ({ input }) => await deleteMedia(input.id, { force: input.force }),
});

/** Delete the row and its files — docs/11 section 5. */
export async function removeMedia(input: unknown): Promise<Result<DeletedMedia>> {
  return await deleteAction(input);
}
