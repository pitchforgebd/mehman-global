import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The menu-item service's own tree logic — docs/06 section 3, Phase 7b.
 *
 * `MenuItem.parentId` is not constrained to depth 2 by the schema (it points
 * at any other `MenuItem`), so that rule lives entirely in
 * `src/server/services/menus.ts`. This file is where it is proven, not the
 * UI — the admin screen only ever *offers* a top-level item as a re-parent
 * target, which is a convenience, not the enforcement.
 *
 * `db` is replaced wholesale, the same way `tests/unit/users-service.test.ts`
 * replaces it: the subject here is the service's own checks, not Prisma or
 * MySQL. `publishContent` is replaced too, so a test can assert a refused
 * write never touched the cache either.
 */
const { db, publishContent } = vi.hoisted(() => ({
  db: {
    menu: { findUnique: vi.fn() },
    menuItem: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn(),
  },
  publishContent: vi.fn(),
}));

vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/cache/publish", () => ({ publishContent }));

let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterEach(() => {
  vi.clearAllMocks();
  process.env = previousEnv;
});

const service = () => import("@/server/services/menus");

const MENU_ID = "menu_header";
const TOP = { id: "item_top", menuId: MENU_ID, parentId: null, isVisible: true };
const CHILD = { id: "item_child", menuId: MENU_ID, parentId: TOP.id, isVisible: true };
const OTHER_MENU_TOP = { id: "item_other_top", menuId: "menu_legal", parentId: null };

const LINK_NONE = { kind: "none" as const };

function findUniqueMenuItem(
  rows: Record<string, { id: string; menuId: string; parentId: string | null }>,
) {
  db.menuItem.findUnique.mockImplementation(({ where }: { where: { id: string } }) => {
    const row = rows[where.id];
    return Promise.resolve(row ? { ...row } : null);
  });
}

/* ── creating under a parent that is already a child ───────────────────── */

describe("createMenuItem", () => {
  it("refuses a parent that is itself a child — depth 2 is the limit", async () => {
    const { createMenuItem } = await service();
    db.menu.findUnique.mockResolvedValue({ id: MENU_ID });
    findUniqueMenuItem({ [CHILD.id]: CHILD });

    const result = await createMenuItem(MENU_ID, {
      parentId: CHILD.id,
      label: "Grandchild",
      link: LINK_NONE,
      isVisible: true,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("two levels deep");
    expect(db.menuItem.create).not.toHaveBeenCalled();
    expect(publishContent).not.toHaveBeenCalled();
  });

  it("refuses a parent from a different menu", async () => {
    const { createMenuItem } = await service();
    db.menu.findUnique.mockResolvedValue({ id: MENU_ID });
    findUniqueMenuItem({ [OTHER_MENU_TOP.id]: OTHER_MENU_TOP });

    const result = await createMenuItem(MENU_ID, {
      parentId: OTHER_MENU_TOP.id,
      label: "Cross-menu child",
      link: LINK_NONE,
      isVisible: true,
    });

    expect(result.ok).toBe(false);
    expect(db.menuItem.create).not.toHaveBeenCalled();
  });

  it("appends at the end of its sibling list, under a top-level parent", async () => {
    const { createMenuItem } = await service();
    db.menu.findUnique.mockResolvedValue({ id: MENU_ID });
    findUniqueMenuItem({ [TOP.id]: TOP });
    db.menuItem.count.mockResolvedValue(2);
    // Two are left of three: a count would reuse the last one's place.
    db.menuItem.aggregate.mockResolvedValue({ _max: { sortOrder: 2 } });
    db.menuItem.create.mockResolvedValue({ id: "item_new" });

    const result = await createMenuItem(MENU_ID, {
      parentId: TOP.id,
      label: "New child",
      link: LINK_NONE,
      isVisible: true,
    });

    expect(result.ok).toBe(true);
    expect(db.menuItem.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ sortOrder: 3 }) }),
    );
    expect(publishContent).toHaveBeenCalledWith(["menus"]);
  });

  it("refuses a visible item the header has no room for, and takes a hidden one", async () => {
    const { createMenuItem } = await service();
    db.menu.findUnique.mockResolvedValue({ id: MENU_ID, key: "header" });
    db.menuItem.count.mockResolvedValue(8);
    db.menuItem.aggregate.mockResolvedValue({ _max: { sortOrder: 7 } });
    db.menuItem.create.mockResolvedValue({ id: "item_new" });
    const item = { label: "Ninth", link: LINK_NONE };

    const refused = await createMenuItem(MENU_ID, { ...item, isVisible: true });
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.error).toContain("room for 8");
    expect(db.menuItem.create).not.toHaveBeenCalled();

    expect((await createMenuItem(MENU_ID, { ...item, isVisible: false })).ok).toBe(true);
  });
});

/* ── reordering siblings ────────────────────────────────────────────────── */

describe("reorderMenuItems", () => {
  it("writes each sibling's new sortOrder, in the order given, and ignores an id that is not actually a sibling", async () => {
    const { reorderMenuItems } = await service();

    // "item_stale" was removed or moved since the screen loaded.
    db.menuItem.findMany.mockResolvedValue([{ id: "a" }, { id: "b" }, { id: "c" }]);
    db.$transaction.mockImplementation((ops: unknown[]) => Promise.resolve(ops));

    const result = await reorderMenuItems(MENU_ID, null, ["c", "item_stale", "a", "b"]);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.count).toBe(3);

    expect(db.menuItem.update).toHaveBeenCalledTimes(3);
    expect(db.menuItem.update).toHaveBeenNthCalledWith(1, {
      where: { id: "c" },
      data: { sortOrder: 0 },
    });
    expect(db.menuItem.update).toHaveBeenNthCalledWith(2, {
      where: { id: "a" },
      data: { sortOrder: 1 },
    });
    expect(db.menuItem.update).toHaveBeenNthCalledWith(3, {
      where: { id: "b" },
      data: { sortOrder: 2 },
    });
    expect(publishContent).toHaveBeenCalledWith(["menus"]);
  });

  it("scopes the write to one sibling level — children of a specific parent, not the whole menu", async () => {
    const { reorderMenuItems } = await service();
    db.menuItem.findMany.mockResolvedValue([{ id: "x" }, { id: "y" }]);
    db.$transaction.mockImplementation((ops: unknown[]) => Promise.resolve(ops));

    await reorderMenuItems(MENU_ID, TOP.id, ["y", "x"]);

    expect(db.menuItem.findMany).toHaveBeenCalledWith({
      where: { menuId: MENU_ID, parentId: TOP.id, id: { in: ["y", "x"] } },
      select: { id: true },
    });
  });
});

/* ── moving an item to a different parent ───────────────────────────────── */

describe("reparentMenuItem", () => {
  it("refuses when the target is itself a child — depth 2 is the limit", async () => {
    const { reparentMenuItem } = await service();
    findUniqueMenuItem({ [TOP.id]: TOP, [CHILD.id]: CHILD });

    // Moving TOP under CHILD would put TOP at depth 2 under a parent that is
    // already depth 1 under something else — depth 3 end to end.
    const result = await reparentMenuItem(TOP.id, CHILD.id);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("two levels deep");
    expect(db.menuItem.update).not.toHaveBeenCalled();
    expect(publishContent).not.toHaveBeenCalled();
  });

  it("refuses an item becoming its own parent", async () => {
    const { reparentMenuItem } = await service();

    const result = await reparentMenuItem(TOP.id, TOP.id);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("own parent");
    expect(db.menuItem.findUnique).not.toHaveBeenCalled();
  });

  it("refuses moving an item that has its own children under another parent", async () => {
    const { reparentMenuItem } = await service();
    findUniqueMenuItem({
      [TOP.id]: TOP,
      [OTHER_MENU_TOP.id]: { ...OTHER_MENU_TOP, menuId: MENU_ID },
    });
    // TOP has one child of its own.
    db.menuItem.count.mockResolvedValue(1);

    const result = await reparentMenuItem(TOP.id, OTHER_MENU_TOP.id);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("its own children");
    expect(db.menuItem.update).not.toHaveBeenCalled();
  });

  it("moves a childless item under a top-level parent, appending it to the new sibling list", async () => {
    const { reparentMenuItem } = await service();
    const target = { id: "item_target", menuId: MENU_ID, parentId: null };
    findUniqueMenuItem({ [CHILD.id]: CHILD, [target.id]: target });
    db.menuItem.count
      .mockResolvedValueOnce(0) // CHILD's own children — none
      .mockResolvedValueOnce(3); // target's existing children
    db.menuItem.aggregate.mockResolvedValue({ _max: { sortOrder: 2 } });

    const result = await reparentMenuItem(CHILD.id, target.id);

    expect(result.ok).toBe(true);
    expect(db.menuItem.update).toHaveBeenCalledWith({
      where: { id: CHILD.id },
      data: { parentId: target.id, sortOrder: 3 },
    });
    expect(publishContent).toHaveBeenCalledWith(["menus"]);
  });

  it("is a no-op when the item is already under that parent", async () => {
    const { reparentMenuItem } = await service();
    findUniqueMenuItem({ [CHILD.id]: CHILD, [TOP.id]: TOP });
    db.menuItem.count.mockResolvedValue(0); // CHILD's own children — none

    const result = await reparentMenuItem(CHILD.id, TOP.id);

    expect(result.ok).toBe(true);
    expect(db.menuItem.update).not.toHaveBeenCalled();
    expect(publishContent).not.toHaveBeenCalled();
  });

  it("moving back to the top level is always allowed, even for an item with children", async () => {
    const { reparentMenuItem } = await service();
    findUniqueMenuItem({ [CHILD.id]: CHILD });
    db.menuItem.count.mockResolvedValue(5);
    db.menuItem.aggregate.mockResolvedValue({ _max: { sortOrder: 4 } });

    const result = await reparentMenuItem(CHILD.id, null);

    expect(result.ok).toBe(true);
    expect(db.menuItem.update).toHaveBeenCalledWith({
      where: { id: CHILD.id },
      data: { parentId: null, sortOrder: 5 },
    });
  });
});

/* ── items and menus that are no longer there ───────────────────────────── */

describe("an id that does not exist", () => {
  it("every write is refused with no update attempted", async () => {
    const { createMenuItem, updateMenuItem, deleteMenuItem, reparentMenuItem } = await service();
    db.menu.findUnique.mockResolvedValue(null);
    db.menuItem.findUnique.mockResolvedValue(null);

    const results = [
      await createMenuItem("menu_gone", { label: "x", link: LINK_NONE, isVisible: true }),
      await updateMenuItem("item_gone", { label: "x", link: LINK_NONE, isVisible: true }),
      await deleteMenuItem("item_gone"),
      await reparentMenuItem("item_gone", null),
    ];

    for (const result of results) expect(result.ok).toBe(false);
    expect(db.menuItem.create).not.toHaveBeenCalled();
    expect(db.menuItem.update).not.toHaveBeenCalled();
    expect(db.menuItem.delete).not.toHaveBeenCalled();
    expect(publishContent).not.toHaveBeenCalled();
  });
});
