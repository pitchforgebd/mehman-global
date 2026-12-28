"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  addImages,
  createAlbum,
  deleteAlbum,
  deleteImage,
  reorderAlbums,
  reorderImages,
  updateAlbum,
  updateImage,
} from "@/server/services/gallery";

/**
 * The Gallery screen's actions. Every one is `gallery:manage`; the screen
 * itself needs `gallery:view`.
 */
const id = z.string().trim().min(1).max(30);
const ids = z.array(id).max(500);

const createAlbumSchema = z.strictObject({ title: z.string().trim().min(1).max(120) });
const createAlbumAction = createAction<typeof createAlbumSchema, { id: string; slug: string }>({
  access: "gallery:manage",
  schema: createAlbumSchema,
  audit: ({ data, input }) => ({
    action: "gallery.album_create",
    entityType: "gallery_album",
    entityId: data.id,
    summary: input.title,
  }),
  handler: async ({ input }) => await createAlbum(input.title),
});
export async function addAlbum(input: unknown): Promise<Result<{ id: string; slug: string }>> {
  return await createAlbumAction(input);
}

const updateAlbumSchema = z.strictObject({
  id,
  title: z.string().trim().min(1).max(120),
  isVisible: z.boolean(),
});
const updateAlbumAction = createAction<typeof updateAlbumSchema, { id: string }>({
  access: "gallery:manage",
  schema: updateAlbumSchema,
  audit: ({ input }) => ({
    action: "gallery.album_update",
    entityType: "gallery_album",
    entityId: input.id,
    summary: input.title,
  }),
  handler: async ({ input }) =>
    await updateAlbum(input.id, { title: input.title, isVisible: input.isVisible }),
});
export async function saveAlbum(input: unknown): Promise<Result<{ id: string }>> {
  return await updateAlbumAction(input);
}

const idSchema = z.strictObject({ id });
const deleteAlbumAction = createAction<typeof idSchema, { id: string; title: string }>({
  access: "gallery:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "gallery.album_delete",
    entityType: "gallery_album",
    entityId: data.id,
    summary: data.title,
  }),
  handler: async ({ input }) => await deleteAlbum(input.id),
});
export async function removeAlbum(input: unknown): Promise<Result<{ id: string; title: string }>> {
  return await deleteAlbumAction(input);
}

const reorderSchema = z.strictObject({ ids });
const reorderAlbumsAction = createAction<typeof reorderSchema, { count: number }>({
  access: "gallery:manage",
  schema: reorderSchema,
  audit: () => ({ action: "gallery.album_reorder", entityType: "gallery_album" }),
  handler: async ({ input }) => await reorderAlbums(input.ids),
});
export async function saveAlbumOrder(input: unknown): Promise<Result<{ count: number }>> {
  return await reorderAlbumsAction(input);
}

const addImagesSchema = z.strictObject({
  albumId: id,
  items: z
    .array(z.strictObject({ mediaId: id, alt: z.string().trim().min(1).max(200) }))
    .min(1)
    .max(40),
});
const addImagesAction = createAction<typeof addImagesSchema, { added: number }>({
  access: "gallery:manage",
  schema: addImagesSchema,
  audit: ({ data, input }) => ({
    action: "gallery.images_add",
    entityType: "gallery_album",
    entityId: input.albumId,
    summary: `${data.added} image${data.added === 1 ? "" : "s"}`,
  }),
  handler: async ({ input }) => await addImages(input.albumId, input.items),
});
export async function addGalleryImages(input: unknown): Promise<Result<{ added: number }>> {
  return await addImagesAction(input);
}

const updateImageSchema = z.strictObject({
  id,
  alt: z.string().trim().min(1).max(200),
  caption: z.string().trim().max(160).nullable(),
  size: z.enum(["NORMAL", "WIDE", "LARGE"]),
  showOnHome: z.boolean(),
  isVisible: z.boolean(),
});
const updateImageAction = createAction<typeof updateImageSchema, { id: string }>({
  access: "gallery:manage",
  schema: updateImageSchema,
  audit: ({ input }) => ({
    action: "gallery.image_update",
    entityType: "gallery_image",
    entityId: input.id,
  }),
  handler: async ({ input }) =>
    await updateImage(input.id, {
      alt: input.alt,
      caption: input.caption ? input.caption : null,
      size: input.size,
      showOnHome: input.showOnHome,
      isVisible: input.isVisible,
    }),
});
export async function saveGalleryImage(input: unknown): Promise<Result<{ id: string }>> {
  return await updateImageAction(input);
}

const deleteImageAction = createAction<typeof idSchema, { id: string; albumId: string }>({
  access: "gallery:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "gallery.image_delete",
    entityType: "gallery_image",
    entityId: data.id,
  }),
  handler: async ({ input }) => await deleteImage(input.id),
});
export async function removeGalleryImage(
  input: unknown,
): Promise<Result<{ id: string; albumId: string }>> {
  return await deleteImageAction(input);
}

const reorderImagesSchema = z.strictObject({ albumId: id, ids });
const reorderImagesAction = createAction<typeof reorderImagesSchema, { count: number }>({
  access: "gallery:manage",
  schema: reorderImagesSchema,
  audit: ({ input }) => ({
    action: "gallery.image_reorder",
    entityType: "gallery_album",
    entityId: input.albumId,
  }),
  handler: async ({ input }) => await reorderImages(input.albumId, input.ids),
});
export async function saveGalleryImageOrder(input: unknown): Promise<Result<{ count: number }>> {
  return await reorderImagesAction(input);
}
