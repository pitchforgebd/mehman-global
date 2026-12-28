"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { richDocSchema } from "@/lib/rich-doc";
import { createAction } from "@/server/actions/create-action";
import { can } from "@/server/rbac/roles";
import { restoreSections, saveService } from "@/server/services/service-details";

/** The Services screen's form (D-170). Ordering and deleting stay in `pages.ts`. */
const id = z.string().trim().min(1).max(30);
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this to ${max} characters`)
    .nullable()
    .transform((value) => (value ? value : null));

const serviceSchema = z.strictObject({
  id: id.nullable(),
  title: z.string().trim().min(1, "Enter a name").max(80, "Keep this to 80 characters"),
  category: optional(80),
  subtitle: optional(160),
  imageMediaId: id.nullable(),
  imageAlt: optional(200),
  shortDescription: optional(300),
  longDescription: richDocSchema,
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Small letters, numbers and single hyphens only"),
  // The columns of `SeoMeta`, which every page shares.
  seoTitle: optional(70),
  seoDescription: optional(170),
  showOnHome: z.boolean(),
  isVisible: z.boolean(),
});

const serviceSave = createAction<typeof serviceSchema, { id: string; slug: string }>({
  access: "pages:edit",
  schema: serviceSchema,
  audit: ({ input, data }) => ({
    action: input.id ? "service.update" : "service.create",
    entityType: "page",
    entityId: data.id,
    summary: `${input.title} (/${data.slug})`,
  }),
  handler: async ({ input: { id: pageId, ...input }, user }) =>
    await saveService(pageId, input, {
      create: can(user, "pages:create"),
      publish: can(user, "pages:publish"),
    }),
});
export async function saveServiceAction(
  input: unknown,
): Promise<Result<{ id: string; slug: string }>> {
  return await serviceSave(input);
}

const idSchema = z.strictObject({ id });
const serviceRestore = createAction<typeof idSchema, { id: string; title: string }>({
  access: "pages:publish",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "service.restore_sections",
    entityType: "page",
    entityId: data.id,
    summary: data.title,
  }),
  handler: async ({ input }) => await restoreSections(input.id),
});
export async function restoreServiceSectionsAction(
  input: unknown,
): Promise<Result<{ id: string; title: string }>> {
  return await serviceRestore(input);
}
