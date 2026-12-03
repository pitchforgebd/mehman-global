import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import type { MenuLink } from "@/server/repositories/menus";

/**
 * What happens to a `MenuItem` between the tree editor and the database —
 * docs/06 section 3, Phase 7b.
 *
 * The schema does not enforce max depth 2 (`MenuItem.parentId` points at any
 * other `MenuItem`), so that rule lives here, in both directions: a new item
 * cannot be created under a parent that is itself a child, and an existing
 * item cannot be moved to make that true either. Every write that changes
 * what a visitor's header or footer shows calls `publishContent(["menus"])`.
 */

async function parentDepthProblem(menuId: string, parentId: string): Promise<string | null> {
  const parent = await db.menuItem.findUnique({
    where: { id: parentId },
    select: { id: true, menuId: true, parentId: true },
  });
  if (!parent || parent.menuId !== menuId) return "That parent no longer exists.";
  if (parent.parentId) {
    return "A menu item nested two levels deep cannot have children of its own.";
  }
  return null;
}

export type CreateMenuItemInput = {
  readonly parentId?: string | null | undefined;
  readonly label: string;
  readonly link: MenuLink;
  readonly description?: string | null | undefined;
  readonly icon?: string | null | undefined;
  readonly isVisible: boolean;
};

export type CreatedMenuItem = { readonly id: string };

/** Appends at the end of its sibling list — the screen always has the full list, so there is nothing partial to merge into. */
export async function createMenuItem(
  menuId: string,
  input: CreateMenuItemInput,
): Promise<Result<CreatedMenuItem>> {
  const menu = await db.menu.findUnique({ where: { id: menuId }, select: { id: true } });
  if (!menu) return fail("That menu no longer exists.");

  const parentId = input.parentId ?? null;
  if (parentId) {
    const problem = await parentDepthProblem(menuId, parentId);
    if (problem) return fail(problem);
  }

  const siblingCount = await db.menuItem.count({ where: { menuId, parentId } });

  const row = await db.menuItem.create({
    data: {
      menuId,
      parentId,
      label: input.label.trim().slice(0, 80),
      link: input.link,
      description: input.description?.trim() || null,
      icon: input.icon || null,
      sortOrder: siblingCount,
      isVisible: input.isVisible,
    },
    select: { id: true },
  });

  await publishContent(["menus"]);
  return ok({ id: row.id });
}

export type UpdateMenuItemInput = {
  readonly label: string;
  readonly link: MenuLink;
  readonly description?: string | null | undefined;
  readonly icon?: string | null | undefined;
  readonly isVisible: boolean;
};

export type UpdatedMenuItem = { readonly id: string };

/** Label, link, icon, description, visibility — never `parentId`; that is `reparentMenuItem`'s own job. */
export async function updateMenuItem(
  id: string,
  input: UpdateMenuItemInput,
): Promise<Result<UpdatedMenuItem>> {
  const existing = await db.menuItem.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return fail("That menu item no longer exists.");

  await db.menuItem.update({
    where: { id },
    data: {
      label: input.label.trim().slice(0, 80),
      link: input.link,
      description: input.description?.trim() || null,
      icon: input.icon || null,
      isVisible: input.isVisible,
    },
  });

  await publishContent(["menus"]);
  return ok({ id });
}

export type DeletedMenuItem = {
  readonly id: string;
  readonly label: string;
  readonly childCount: number;
};

/** Children cascade per the schema (`onDelete: Cascade` on the self-relation) — the confirm dialog says so, this does not rely on it silently. */
export async function deleteMenuItem(id: string): Promise<Result<DeletedMenuItem>> {
  const existing = await db.menuItem.findUnique({
    where: { id },
    select: { id: true, label: true, _count: { select: { children: true } } },
  });
  if (!existing) return fail("That menu item no longer exists.");

  await db.menuItem.delete({ where: { id } });
  await publishContent(["menus"]);

  return ok({ id: existing.id, label: existing.label, childCount: existing._count.children });
}

/**
 * Siblings only — a transaction of `sortOrder` writes, same shape as
 * `reorderServices` (`src/server/services/pages.ts`). Ids the caller sends
 * that are not actually siblings of `parentId` within `menuId` (a tree that
 * changed under them since the screen loaded) are ignored rather than
 * failing the whole save.
 */
export async function reorderMenuItems(
  menuId: string,
  parentId: string | null,
  orderedIds: readonly string[],
): Promise<Result<{ count: number }>> {
  const siblings = await db.menuItem.findMany({
    where: { menuId, parentId, id: { in: [...orderedIds] } },
    select: { id: true },
  });
  const known = new Set(siblings.map((row) => row.id));
  const ids = orderedIds.filter((id) => known.has(id));

  await db.$transaction(
    ids.map((id, index) => db.menuItem.update({ where: { id }, data: { sortOrder: index } })),
  );
  await publishContent(["menus"]);

  return ok({ count: ids.length });
}

export type ReparentedMenuItem = { readonly id: string };

/**
 * Move an item to a different parent (or to the top level, with
 * `newParentId: null`) — docs/06 §3's "Parent" select, not drag.
 *
 * Depth 2 is enforced from both ends: `newParentId` must not itself be a
 * child of anything (that would put the moved item at depth 3), and the
 * moved item must not have children of its own when it is being moved under
 * a parent (that would put *its* children at depth 3). The UI only ever
 * offers a top-level item as a target, so the first case is normally caught
 * before it gets here — this is the real enforcement, not a second opinion.
 */
export async function reparentMenuItem(
  itemId: string,
  newParentId: string | null,
): Promise<Result<ReparentedMenuItem>> {
  if (newParentId === itemId) return fail("A menu item cannot be its own parent.");

  const item = await db.menuItem.findUnique({
    where: { id: itemId },
    select: { id: true, menuId: true, parentId: true },
  });
  if (!item) return fail("That menu item no longer exists.");

  if (newParentId) {
    const problem = await parentDepthProblem(item.menuId, newParentId);
    if (problem) return fail(problem);

    const childCount = await db.menuItem.count({ where: { parentId: itemId } });
    if (childCount > 0) {
      return fail(
        "This item has its own children — move or remove them first, or leave it at the top level.",
      );
    }
  }

  if (item.parentId === newParentId) return ok({ id: itemId });

  const siblingCount = await db.menuItem.count({
    where: { menuId: item.menuId, parentId: newParentId },
  });

  await db.menuItem.update({
    where: { id: itemId },
    data: { parentId: newParentId, sortOrder: siblingCount },
  });

  await publishContent(["menus"]);
  return ok({ id: itemId });
}
