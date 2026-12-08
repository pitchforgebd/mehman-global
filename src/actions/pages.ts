"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  createPage,
  deletePage,
  duplicatePage,
  reorderServices,
  updatePageSettings,
  type CreatedPage,
  type DeletedPage,
  type SavedPageSettings,
} from "@/server/services/pages";
import type { FormState } from "@/actions/auth";

/**
 * The page-level actions — create, duplicate, Settings tab, delete.
 *
 * Publishing, revisions, the SEO tab and saving sections each go through
 * `createAction` too, but from their own files (`page-publish.ts`,
 * `page-sections.ts`): Phase 7a splits across two people working at once,
 * and a shared action file is a shared place for their edits to collide.
 * This file is page-level housekeeping only.
 */
export type { FormState } from "@/actions/auth";

const TEMPLATES = ["HOME", "STANDARD", "SERVICE", "FORM", "LEGAL"] as const;

const createSchema = z.strictObject({
  title: z.string().trim().min(1).max(160),
  template: z.enum(TEMPLATES),
  parentId: z.string().trim().min(1).max(30).optional(),
});

const createPageAction = createAction<typeof createSchema, CreatedPage>({
  access: "pages:create",
  schema: createSchema,
  audit: ({ data, input }) => ({
    action: "page.create",
    entityType: "page",
    entityId: data.id,
    summary: `${input.title} (/${data.slug})`,
  }),
  handler: async ({ input }) =>
    await createPage({
      title: input.title,
      template: input.template,
      ...(input.parentId ? { parentId: input.parentId } : {}),
    }),
});

/** A fresh, unpublished page — docs/06 section 1's create flow. */
export async function newPage(input: unknown): Promise<Result<CreatedPage>> {
  return await createPageAction(input);
}

const createServiceSchema = z.strictObject({
  title: z.string().trim().min(1).max(160),
});

/**
 * `/admin/services`' own "Add service" button — docs/06 section 1.
 *
 * A service is a page with `template: "SERVICE"` and `isServicePage: true`
 * (`prisma/schema.prisma`), and until now the only way to set both was an
 * unobvious two-step trip: create a page, pick "Service" from the generic
 * template picker, then separately open that page's own Settings tab and
 * tick "List this page in the services manager." This sets both at once, so
 * the one button on the Services screen does what it looks like it does.
 */
const createServiceAction = createAction<typeof createServiceSchema, CreatedPage>({
  access: "pages:create",
  schema: createServiceSchema,
  audit: ({ data, input }) => ({
    action: "page.create",
    entityType: "page",
    entityId: data.id,
    summary: `${input.title} (/${data.slug}), service`,
  }),
  handler: async ({ input }) =>
    await createPage({ title: input.title, template: "SERVICE", isServicePage: true }),
});

/** A fresh, unpublished service page — `isServicePage` set on creation. */
export async function newService(input: unknown): Promise<Result<CreatedPage>> {
  return await createServiceAction(input);
}

const idSchema = z.strictObject({ id: z.string().trim().min(1).max(30) });

const duplicatePageAction = createAction<typeof idSchema, CreatedPage>({
  access: "pages:create",
  schema: idSchema,
  audit: ({ data, input }) => ({
    action: "page.duplicate",
    entityType: "page",
    entityId: data.id,
    summary: `from ${input.id}, as /${data.slug}`,
  }),
  handler: async ({ input }) => await duplicatePage(input.id),
});

/** A copy of a page's current draft, as its own unpublished page. */
export async function copyPage(input: unknown): Promise<Result<CreatedPage>> {
  return await duplicatePageAction(input);
}

const settingsSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  title: z.string().trim().min(1).max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(191)
    // Empty is only ever the home page's own slug, and the Settings form
    // cannot create a second one — `updatePageSettings` refuses the home
    // page's slug changing at all.
    .regex(/^$|^[a-z0-9][a-z0-9-]*$/, "Use lower-case letters, numbers and hyphens."),
  template: z.enum(TEMPLATES),
  parentId: z.string().trim().min(1).max(30).nullable(),
  includeInSitemap: z.boolean(),
  isServicePage: z.boolean(),
  serviceIcon: z.string().trim().max(60).nullable(),
  serviceSummary: z.string().trim().max(200).nullable(),
  serviceOrder: z.number().int().min(0).max(999),
});

const updateSettingsAction = createAction<typeof settingsSchema, SavedPageSettings>({
  access: "pages:edit",
  schema: settingsSchema,
  audit: ({ data, input }) => ({
    action: "page.settings",
    entityType: "page",
    entityId: input.id,
    summary: `${input.title} (/${data.slug})`,
  }),
  handler: async ({ input }) => await updatePageSettings(input),
});

/** The Settings tab — title, slug, template, parent, sitemap, service flags. */
export async function savePageSettings(input: unknown): Promise<Result<SavedPageSettings>> {
  return await updateSettingsAction(input);
}

const deletePageAction = createAction<typeof idSchema, DeletedPage>({
  access: "pages:delete",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "page.delete",
    entityType: "page",
    entityId: data.id,
    summary: data.title,
  }),
  handler: async ({ input }) => await deletePage(input.id),
});

/** docs/06 section 1: the home page and the system pages cannot reach this. */
export async function removePage(input: unknown): Promise<Result<DeletedPage>> {
  return await deletePageAction(input);
}

const reorderSchema = z.strictObject({
  ids: z.array(z.string().trim().min(1).max(30)).min(1).max(100),
});

const reorderServicesAction = createAction<typeof reorderSchema, { count: number }>({
  access: "pages:edit",
  schema: reorderSchema,
  audit: ({ data }) => ({
    action: "page.services_reorder",
    entityType: "page",
    summary: `${data.count} service page(s) reordered`,
  }),
  handler: async ({ input }) => await reorderServices(input.ids),
});

/** The services manager's drag order — docs/06 section 1. */
export async function saveServiceOrder(input: unknown): Promise<Result<{ count: number }>> {
  return await reorderServicesAction(input);
}

/* ── the Settings tab's form ───────────────────────────────────────────── */

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function stateFrom(result: Result<unknown>, notice?: string): FormState {
  if (result.ok) return notice ? { notice } : null;
  return {
    error: result.error,
    ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
  };
}

/**
 * The "new page" dialog on the pages list — docs/06 section 1.
 *
 * Redirects straight into the editor on success rather than returning a
 * notice: there is nothing to look at on the list that the editor does not
 * already show, and a page that was just created is a page somebody is about
 * to fill in.
 */
export async function newPageFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parentId = text(form, "parentId");
  const result = await newPage({
    title: text(form, "title"),
    template: text(form, "template") || "STANDARD",
    ...(parentId ? { parentId } : {}),
  });

  if (!result.ok) return stateFrom(result);
  redirect(`/admin/pages/${result.data.id}`);
}

/** The "Add service" dialog on `/admin/services` — same redirect-into-the-editor shape. */
export async function newServiceFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await newService({ title: text(form, "title") });

  if (!result.ok) return stateFrom(result);
  redirect(`/admin/pages/${result.data.id}`);
}

export async function duplicatePageFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await copyPage({ id: text(form, "id") });
  if (!result.ok) return stateFrom(result);
  redirect(`/admin/pages/${result.data.id}`);
}

export async function deletePageFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await removePage({ id: text(form, "id") });
  return stateFrom(result, result.ok ? `"${result.data.title}" was deleted.` : undefined);
}

export async function pageSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const parentId = text(form, "parentId");
  const serviceIcon = text(form, "serviceIcon");
  const serviceSummary = text(form, "serviceSummary");
  const serviceOrder = Number.parseInt(text(form, "serviceOrder") || "0", 10);

  const result = await savePageSettings({
    id: text(form, "id"),
    title: text(form, "title"),
    slug: text(form, "slug"),
    template: text(form, "template"),
    parentId: parentId || null,
    includeInSitemap: form.get("includeInSitemap") === "on",
    isServicePage: form.get("isServicePage") === "on",
    serviceIcon: serviceIcon || null,
    serviceSummary: serviceSummary || null,
    serviceOrder: Number.isNaN(serviceOrder) ? 0 : serviceOrder,
  });

  return stateFrom(result, result.ok ? "Settings saved." : undefined);
}
