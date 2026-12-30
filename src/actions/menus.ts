"use server";

import { z } from "zod";

import { MENU_LIMITS } from "@/content/contract";
import type { Result } from "@/lib/result";
import { menuLinkSchema } from "@/server/repositories/menus";
import { createAction } from "@/server/actions/create-action";
import {
  createMenuItem,
  deleteMenuItem,
  reorderMenuItems,
  reparentMenuItem,
  updateMenuItem,
  type CreatedMenuItem,
  type DeletedMenuItem,
  type ReparentedMenuItem,
  type UpdatedMenuItem,
} from "@/server/services/menus";

/**
 * The menu-item actions — docs/06 section 3, Phase 7b.
 *
 * Every one of these is `menus:manage`: the permission key is seeded already
 * (`src/server/auth/permissions.ts`) and there is no separate view permission
 * for this screen.
 */
const idSchema = z.strictObject({ id: z.string().trim().min(1).max(30) });

const itemFieldsSchema = {
  label: z
    .string()
    .trim()
    .min(1, "Enter a label")
    .max(MENU_LIMITS.label, `Keep this to ${MENU_LIMITS.label} characters`),
  link: menuLinkSchema,
  description: z
    .string()
    .trim()
    .max(MENU_LIMITS.description, `Keep this to ${MENU_LIMITS.description} characters`)
    .nullable()
    .optional(),
  icon: z.string().trim().max(60).nullable().optional(),
  isVisible: z.boolean(),
};

const createSchema = z.strictObject({
  menuId: z.string().trim().min(1).max(30),
  parentId: z.string().trim().min(1).max(30).nullable().optional(),
  ...itemFieldsSchema,
});

const createMenuItemAction = createAction<typeof createSchema, CreatedMenuItem>({
  access: "menus:manage",
  schema: createSchema,
  audit: ({ data, input }) => ({
    action: "menu_item.create",
    entityType: "menu_item",
    entityId: data.id,
    summary: input.label,
  }),
  handler: async ({ input }) =>
    await createMenuItem(input.menuId, {
      parentId: input.parentId ?? null,
      label: input.label,
      link: input.link,
      description: input.description ?? null,
      icon: input.icon ?? null,
      isVisible: input.isVisible,
    }),
});

/** A new item, appended at the end of its sibling list. */
export async function addMenuItem(input: unknown): Promise<Result<CreatedMenuItem>> {
  return await createMenuItemAction(input);
}

const updateSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  ...itemFieldsSchema,
});

const updateMenuItemAction = createAction<typeof updateSchema, UpdatedMenuItem>({
  access: "menus:manage",
  schema: updateSchema,
  audit: ({ input }) => ({
    action: "menu_item.update",
    entityType: "menu_item",
    entityId: input.id,
    summary: input.label,
  }),
  handler: async ({ input }) =>
    await updateMenuItem(input.id, {
      label: input.label,
      link: input.link,
      description: input.description ?? null,
      icon: input.icon ?? null,
      isVisible: input.isVisible,
    }),
});

/** Label, link, icon, description, visibility — never the parent. */
export async function saveMenuItem(input: unknown): Promise<Result<UpdatedMenuItem>> {
  return await updateMenuItemAction(input);
}

const deleteMenuItemAction = createAction<typeof idSchema, DeletedMenuItem>({
  access: "menus:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "menu_item.delete",
    entityType: "menu_item",
    entityId: data.id,
    summary:
      data.childCount > 0 ? `${data.label} (with ${data.childCount} child item(s))` : data.label,
  }),
  handler: async ({ input }) => await deleteMenuItem(input.id),
});

/** Children cascade — the confirm dialog this backs says so. */
export async function removeMenuItem(input: unknown): Promise<Result<DeletedMenuItem>> {
  return await deleteMenuItemAction(input);
}

const reorderSchema = z.strictObject({
  menuId: z.string().trim().min(1).max(30),
  parentId: z.string().trim().min(1).max(30).nullable(),
  ids: z.array(z.string().trim().min(1).max(30)).min(1).max(200),
});

const reorderMenuItemsAction = createAction<typeof reorderSchema, { count: number }>({
  access: "menus:manage",
  schema: reorderSchema,
  audit: ({ data }) => ({
    action: "menu_item.reorder",
    entityType: "menu_item",
    summary: `${data.count} item(s) reordered`,
  }),
  handler: async ({ input }) => await reorderMenuItems(input.menuId, input.parentId, input.ids),
});

/** Drag order within one sibling level — the top-level list, or one parent's children. */
export async function reorderMenuItemsForLevel(input: unknown): Promise<Result<{ count: number }>> {
  return await reorderMenuItemsAction(input);
}

const reparentSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  parentId: z.string().trim().min(1).max(30).nullable(),
});

const reparentMenuItemAction = createAction<typeof reparentSchema, ReparentedMenuItem>({
  access: "menus:manage",
  schema: reparentSchema,
  audit: ({ data, input }) => ({
    action: "menu_item.reparent",
    entityType: "menu_item",
    entityId: data.id,
    summary: input.parentId ? `moved under ${input.parentId}` : "moved to the top level",
  }),
  handler: async ({ input }) => await reparentMenuItem(input.id, input.parentId),
});

/** The "Parent" select — move an item under a different top-level item, or back to the top level. */
export async function moveMenuItem(input: unknown): Promise<Result<ReparentedMenuItem>> {
  return await reparentMenuItemAction(input);
}
