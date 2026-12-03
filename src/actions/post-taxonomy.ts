"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  createCategory,
  createTag,
  deleteCategory,
  deleteTag,
  findOrCreateTag,
  updateCategory,
  updateTag,
  type DeletedCategory,
  type DeletedTag,
  type FoundOrCreatedTag,
  type SavedCategory,
  type SavedTag,
} from "@/server/services/post-taxonomy";
import type { FormState } from "@/actions/auth";

/**
 * Categories and tags — Phase 7b Stage 1, docs/06 section 1.
 *
 * Gated by `taxonomy:manage`, not `posts:edit`. That permission already
 * exists in `src/server/auth/permissions.ts` and in `docs/07-security-auth-rbac.md`
 * — seeded onto Admin and Editor, left off SEO Manager and Recruiter — so it
 * is used here rather than reached for `posts:edit` a second time: the two
 * keys answer different questions (can this account change what a post says,
 * versus can it change the shared vocabulary every post draws from), and the
 * key for the second question was already there, unused, waiting for this
 * screen.
 */
export type { FormState } from "@/actions/auth";

const idSchema = z.strictObject({ id: z.string().trim().min(1).max(30) });

/* ── categories ─────────────────────────────────────────────────────────── */

const categorySlug = z
  .string()
  .trim()
  .toLowerCase()
  .max(100)
  .regex(/^$|^[a-z0-9][a-z0-9-]*$/, "Use lower-case letters, numbers and hyphens.")
  .optional();

const categorySchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  slug: categorySlug,
  description: z.string().trim().max(300).nullable(),
  sortOrder: z.number().int().min(0).max(999),
});

const createCategoryAction = createAction<typeof categorySchema, SavedCategory>({
  access: "taxonomy:manage",
  schema: categorySchema,
  audit: ({ data, input }) => ({
    action: "post_category.create",
    entityType: "post_category",
    entityId: data.id,
    summary: `${input.name} (/${data.slug})`,
  }),
  handler: async ({ input }) => await createCategory(input),
});

export async function newCategory(input: unknown): Promise<Result<SavedCategory>> {
  return await createCategoryAction(input);
}

const updateCategorySchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(80),
  slug: categorySlug,
  description: z.string().trim().max(300).nullable(),
  sortOrder: z.number().int().min(0).max(999),
});

const updateCategoryAction = createAction<typeof updateCategorySchema, SavedCategory>({
  access: "taxonomy:manage",
  schema: updateCategorySchema,
  audit: ({ data, input }) => ({
    action: "post_category.update",
    entityType: "post_category",
    entityId: input.id,
    summary: `${input.name} (/${data.slug})`,
  }),
  handler: async ({ input }) => await updateCategory(input.id, input),
});

export async function saveCategory(input: unknown): Promise<Result<SavedCategory>> {
  return await updateCategoryAction(input);
}

const deleteCategoryAction = createAction<typeof idSchema, DeletedCategory>({
  access: "taxonomy:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "post_category.delete",
    entityType: "post_category",
    entityId: data.id,
    summary: data.name,
  }),
  handler: async ({ input }) => await deleteCategory(input.id),
});

export async function removeCategory(input: unknown): Promise<Result<DeletedCategory>> {
  return await deleteCategoryAction(input);
}

/* ── tags ───────────────────────────────────────────────────────────────── */

const tagSlug = z
  .string()
  .trim()
  .toLowerCase()
  .max(80)
  .regex(/^$|^[a-z0-9][a-z0-9-]*$/, "Use lower-case letters, numbers and hyphens.")
  .optional();

const tagSchema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  slug: tagSlug,
});

const createTagAction = createAction<typeof tagSchema, SavedTag>({
  access: "taxonomy:manage",
  schema: tagSchema,
  audit: ({ data, input }) => ({
    action: "post_tag.create",
    entityType: "post_tag",
    entityId: data.id,
    summary: `${input.name} (/${data.slug})`,
  }),
  handler: async ({ input }) => await createTag(input),
});

export async function newTag(input: unknown): Promise<Result<SavedTag>> {
  return await createTagAction(input);
}

const updateTagSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(60),
  slug: tagSlug,
});

const updateTagAction = createAction<typeof updateTagSchema, SavedTag>({
  access: "taxonomy:manage",
  schema: updateTagSchema,
  audit: ({ data, input }) => ({
    action: "post_tag.update",
    entityType: "post_tag",
    entityId: input.id,
    summary: `${input.name} (/${data.slug})`,
  }),
  handler: async ({ input }) => await updateTag(input.id, input),
});

export async function saveTag(input: unknown): Promise<Result<SavedTag>> {
  return await updateTagAction(input);
}

const deleteTagAction = createAction<typeof idSchema, DeletedTag>({
  access: "taxonomy:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "post_tag.delete",
    entityType: "post_tag",
    entityId: data.id,
    summary: data.name,
  }),
  handler: async ({ input }) => await deleteTag(input.id),
});

export async function removeTag(input: unknown): Promise<Result<DeletedTag>> {
  return await deleteTagAction(input);
}

const findOrCreateSchema = z.strictObject({ name: z.string().trim().min(1).max(60) });

const findOrCreateTagActionInner = createAction<typeof findOrCreateSchema, FoundOrCreatedTag>({
  // `posts:edit`, not `taxonomy:manage`: this is reached from inside the post
  // editor by whoever may write a post, the same way the Content tab's
  // category/tag checkboxes are shown to them, not to whoever manages the
  // taxonomy screens. An Editor who can write a post can tag it with a word
  // that does not exist yet.
  access: "posts:edit",
  schema: findOrCreateSchema,
  audit: ({ data, input }) => ({
    action: "post_tag.find_or_create",
    entityType: "post_tag",
    entityId: data.id,
    summary: input.name,
  }),
  handler: async ({ input }) => await findOrCreateTag(input.name),
});

/** The post editor's inline "add a tag" field. */
export async function findOrCreateTagAction(input: unknown): Promise<Result<FoundOrCreatedTag>> {
  return await findOrCreateTagActionInner(input);
}

/* ── FormState wrappers for the categories/tags admin screens ────────────── */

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

function sortOrderOf(form: FormData): number {
  const parsed = Number.parseInt(text(form, "sortOrder") || "0", 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export async function categoryFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  const id = text(form, "id");
  const payload = {
    name: text(form, "name"),
    slug: text(form, "slug"),
    description: optionalText(form, "description"),
    sortOrder: sortOrderOf(form),
  };
  const result = id ? await saveCategory({ id, ...payload }) : await newCategory(payload);
  return stateFrom(result, result.ok ? "Category saved." : undefined);
}

export async function deleteCategoryFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await removeCategory({ id: text(form, "id") });
  return stateFrom(result, result.ok ? `"${result.data.name}" was deleted.` : undefined);
}

export async function tagFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  const id = text(form, "id");
  const payload = { name: text(form, "name"), slug: text(form, "slug") };
  const result = id ? await saveTag({ id, ...payload }) : await newTag(payload);
  return stateFrom(result, result.ok ? "Tag saved." : undefined);
}

export async function deleteTagFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await removeTag({ id: text(form, "id") });
  return stateFrom(result, result.ok ? `"${result.data.name}" was deleted.` : undefined);
}
