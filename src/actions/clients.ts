"use server";

import { z } from "zod";

import { richDocSchema } from "@/lib/rich-doc";
import { sanitizeUrl } from "@/lib/url";
import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { addClients, deleteClient, reorderClients, updateClient } from "@/server/services/clients";

/** The Clients screen's actions. Every one is `clients:manage`. */
const id = z.string().trim().min(1).max(30);

/** Optional text; blank is stored as nothing. */
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this to ${max} characters`)
    .nullable()
    .transform((value) => (value ? value : null));

const addSchema = z.strictObject({
  items: z
    .array(z.strictObject({ name: z.string().trim().min(1).max(60), logoMediaId: id.nullable() }))
    .min(1)
    .max(40),
});
const addAction = createAction<typeof addSchema, { added: number }>({
  access: "clients:manage",
  schema: addSchema,
  audit: ({ data }) => ({
    action: "client.add",
    entityType: "client",
    summary: `${data.added} client${data.added === 1 ? "" : "s"}`,
  }),
  handler: async ({ input }) => await addClients(input.items),
});
export async function addClientLogos(input: unknown): Promise<Result<{ added: number }>> {
  return await addAction(input);
}

const updateSchema = z.strictObject({
  id,
  name: z.string().trim().min(1, "Enter a name").max(60, "Keep this to 60 characters"),
  logoMediaId: id.nullable(),
  websiteUrl: z
    .string()
    .trim()
    .max(255)
    .nullable()
    .transform((value) => (value ? value : null))
    .refine(
      (value) => value === null || /^https?:\/\//i.test(value),
      "Use a full address starting with http:// or https://",
    )
    .refine(
      (value) => value === null || sanitizeUrl(value) !== null,
      "That address is not allowed",
    ),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Small letters, numbers and single hyphens only"),
  shortDescription: optional(300),
  longDescription: richDocSchema,
  seoTitle: optional(120),
  seoDescription: optional(200),
  isVisible: z.boolean(),
});
const updateAction = createAction<typeof updateSchema, { id: string }>({
  access: "clients:manage",
  schema: updateSchema,
  audit: ({ input }) => ({
    action: "client.update",
    entityType: "client",
    entityId: input.id,
    summary: input.name,
  }),
  handler: async ({ input: { id: rowId, ...input } }) => await updateClient(rowId, input),
});
export async function saveClient(input: unknown): Promise<Result<{ id: string }>> {
  return await updateAction(input);
}

const idSchema = z.strictObject({ id });
const deleteAction = createAction<typeof idSchema, { id: string; name: string }>({
  access: "clients:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "client.delete",
    entityType: "client",
    entityId: data.id,
    summary: data.name,
  }),
  handler: async ({ input }) => await deleteClient(input.id),
});
export async function removeClient(input: unknown): Promise<Result<{ id: string; name: string }>> {
  return await deleteAction(input);
}

const reorderSchema = z.strictObject({ ids: z.array(id).max(500) });
const reorderAction = createAction<typeof reorderSchema, { count: number }>({
  access: "clients:manage",
  schema: reorderSchema,
  audit: () => ({ action: "client.reorder", entityType: "client" }),
  handler: async ({ input }) => await reorderClients(input.ids),
});
export async function saveClientOrder(input: unknown): Promise<Result<{ count: number }>> {
  return await reorderAction(input);
}
