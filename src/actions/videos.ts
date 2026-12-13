"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  createVideo,
  deleteVideo,
  reorderVideos,
  updateVideo,
  type VideoInput,
} from "@/server/services/videos";

/** The Videos screen's actions. Every one is `videos:manage`. */
const id = z.string().trim().min(1).max(30);

const fields = {
  title: z.string().trim().min(1).max(120),
  link: z.string().trim().min(1).max(300),
  posterMediaId: id.nullable(),
  duration: z
    .string()
    .trim()
    .max(8)
    .nullable()
    .transform((value) => (value ? value : null)),
  isVisible: z.boolean(),
};

function inputOf(input: z.output<z.ZodObject<typeof fields>>): VideoInput {
  return {
    title: input.title,
    link: input.link,
    posterMediaId: input.posterMediaId,
    duration: input.duration,
    isVisible: input.isVisible,
  };
}

const createSchema = z.strictObject(fields);
const createAction_ = createAction<typeof createSchema, { id: string }>({
  access: "videos:manage",
  schema: createSchema,
  audit: ({ data, input }) => ({
    action: "video.create",
    entityType: "video",
    entityId: data.id,
    summary: input.title,
  }),
  handler: async ({ input }) => await createVideo(inputOf(input)),
});
export async function addVideo(input: unknown): Promise<Result<{ id: string }>> {
  return await createAction_(input);
}

const updateSchema = z.strictObject({ id, ...fields });
const updateAction = createAction<typeof updateSchema, { id: string }>({
  access: "videos:manage",
  schema: updateSchema,
  audit: ({ input }) => ({
    action: "video.update",
    entityType: "video",
    entityId: input.id,
    summary: input.title,
  }),
  handler: async ({ input }) => await updateVideo(input.id, inputOf(input)),
});
export async function saveVideo(input: unknown): Promise<Result<{ id: string }>> {
  return await updateAction(input);
}

const idSchema = z.strictObject({ id });
const deleteAction = createAction<typeof idSchema, { id: string; title: string }>({
  access: "videos:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "video.delete",
    entityType: "video",
    entityId: data.id,
    summary: data.title,
  }),
  handler: async ({ input }) => await deleteVideo(input.id),
});
export async function removeVideo(input: unknown): Promise<Result<{ id: string; title: string }>> {
  return await deleteAction(input);
}

const reorderSchema = z.strictObject({ ids: z.array(id).max(500) });
const reorderAction = createAction<typeof reorderSchema, { count: number }>({
  access: "videos:manage",
  schema: reorderSchema,
  audit: () => ({ action: "video.reorder", entityType: "video" }),
  handler: async ({ input }) => await reorderVideos(input.ids),
});
export async function saveVideoOrder(input: unknown): Promise<Result<{ count: number }>> {
  return await reorderAction(input);
}
