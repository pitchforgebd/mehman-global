import "server-only";

import { z } from "zod";

import { db } from "@/server/db";
import { linkValueSchema, type LinkValue } from "@/sections/link";

/**
 * Menus and their items, as the admin tree editor reads them — docs/06
 * section 3, Phase 7b.
 *
 * Same three rules as `pages.ts`: explicit row types (never a raw Prisma
 * model), read fresh per request (no `"use cache"` — this is the editor's
 * working tree, not a public read), and the tree is fetched flat and grouped
 * in memory, the same way `database.ts`'s own `toItems` already does for the
 * public read.
 */
export type MenuRow = {
  readonly id: string;
  readonly key: string;
  readonly name: string;
  readonly itemCount: number;
};

/**
 * A menu item's `link` column — a real `LinkValue`, or `{ kind: "none" }` for
 * a parent that only opens a panel (the schema's own comment on `MenuItem`).
 * Not part of `src/sections/link.ts` itself: that file is the public
 * contract's own link type, and "no link at all" is a menu-admin concept the
 * public renderer never needs to parse (`loadMenus`'s `toItems` already turns
 * it into a plain `null` for the public side).
 */
const noLinkSchema = z.object({ kind: z.literal("none") });
export const menuLinkSchema = z.union([linkValueSchema, noLinkSchema]);
export type MenuLink = LinkValue | { readonly kind: "none" };
export const NO_LINK: MenuLink = { kind: "none" };

export type MenuItemRow = {
  readonly id: string;
  readonly label: string;
  readonly link: MenuLink;
  readonly description: string | null;
  readonly icon: string | null;
  readonly sortOrder: number;
  readonly isVisible: boolean;
  readonly parentId: string | null;
};

export type MenuItemNode = MenuItemRow & { readonly children: MenuItemNode[] };

/**
 * A row's `link` column, read back. `safeParse` rather than `parse`: unlike
 * `PageSection.data` (which the editor itself just wrote and `tests/unit/
 * sections.test.ts` already proves every default parses against), a menu
 * item's link has no such guarantee here, and one bad row should not take the
 * whole menu screen down with it — it shows as "opens a panel" instead, which
 * is exactly what an admin can fix from the screen that reported it.
 */
function linkFrom(raw: unknown, label: string): MenuLink {
  const parsed = menuLinkSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  console.error(`[menus] "${label}" has an unreadable link; showing it as "opens a panel"`, raw);
  return NO_LINK;
}

/**
 * Every menu, with how many items it holds.
 *
 * Read from the table itself — docs/06 §3 names "header, footer-services,
 * footer-quick" as examples, not the exhaustive set, and Phase 7a's seed left
 * six rows. `header` sorts first because it is the one an editor opens most
 * often; everything else is alphabetical by key, with nothing hard-coded.
 */
export async function listMenus(): Promise<MenuRow[]> {
  const rows = await db.menu.findMany({
    select: { id: true, key: true, name: true, _count: { select: { items: true } } },
  });

  return [...rows]
    .sort((a, b) => {
      if (a.key === "header") return -1;
      if (b.key === "header") return 1;
      return a.key.localeCompare(b.key);
    })
    .map((row) => ({ id: row.id, key: row.key, name: row.name, itemCount: row._count.items }));
}

/**
 * The two-level tree for one menu, each level ordered by `sortOrder`.
 *
 * One query, fetched flat and grouped by `parentId` in memory — grouping
 * preserves each group's relative order because the single `orderBy` already
 * sorted the whole list, and two siblings' relative order depends only on
 * their own `sortOrder`, never on another group's values.
 */
export async function getMenuTree(menuId: string): Promise<MenuItemNode[]> {
  const rows = await db.menuItem.findMany({
    where: { menuId },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      label: true,
      link: true,
      description: true,
      icon: true,
      sortOrder: true,
      isVisible: true,
      parentId: true,
    },
  });

  const byParent = new Map<string | null, MenuItemRow[]>();
  for (const row of rows) {
    const item: MenuItemRow = {
      id: row.id,
      label: row.label,
      link: linkFrom(row.link, row.label),
      description: row.description,
      icon: row.icon,
      sortOrder: row.sortOrder,
      isVisible: row.isVisible,
      parentId: row.parentId,
    };
    const siblings = byParent.get(row.parentId);
    if (siblings) siblings.push(item);
    else byParent.set(row.parentId, [item]);
  }

  const nodeOf = (item: MenuItemRow): MenuItemNode => ({
    ...item,
    children: (byParent.get(item.id) ?? []).map(nodeOf),
  });

  return (byParent.get(null) ?? []).map(nodeOf);
}
