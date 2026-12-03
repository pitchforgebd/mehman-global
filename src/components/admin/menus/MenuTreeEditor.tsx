"use client";

import { useState } from "react";

import {
  addMenuItem,
  moveMenuItem,
  removeMenuItem,
  reorderMenuItemsForLevel,
  saveMenuItem,
} from "@/actions/menus";
import { EmptyState } from "@/components/admin/Shell";
import {
  MenuItemDialog,
  type MenuItemDialogInitial,
  type MenuItemFormValues,
} from "@/components/admin/menus/MenuItemDialog";
import { SortableList } from "@/components/admin/SortableList";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { Icon } from "@/icons/Icon";
import { iconNames, type IconName } from "@/icons/registry";
import { resolveLink, UnresolvedLinkError, type LinkIndex } from "@/sections/link";
import type { MenuItemNode, MenuLink } from "@/server/repositories/menus";

/**
 * The tree editor for one menu — docs/06 §3, Phase 7b.
 *
 * Two levels, two kinds of `SortableList`: the top-level list, and one more
 * per expanded parent's own children — never a single `DndContext` spanning
 * both, per the approved plan. Moving an item to a different parent is the
 * inline "Parent" select on its row, not drag.
 */
type DialogState =
  | { readonly mode: "create"; readonly parentId: string | null }
  | { readonly mode: "edit"; readonly item: MenuItemNode };

function iconOrFallback(icon: string | null): IconName | null {
  return icon && (iconNames as readonly string[]).includes(icon) ? (icon as IconName) : null;
}

function reorderBranch(
  nodes: readonly MenuItemNode[],
  parentId: string | null,
  ids: readonly string[],
): MenuItemNode[] {
  if (parentId === null) {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    return ids.map((id) => byId.get(id)).filter((node): node is MenuItemNode => !!node);
  }
  return nodes.map((node) =>
    node.id === parentId ? { ...node, children: reorderBranch(node.children, null, ids) } : node,
  );
}

export function MenuTreeEditor({
  menuId,
  menuName,
  tree,
  linkIndex,
}: {
  menuId: string;
  menuName: string;
  tree: readonly MenuItemNode[];
  linkIndex: LinkIndex;
}) {
  const [items, setItems] = useState<readonly MenuItemNode[]>(tree);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [removeTarget, setRemoveTarget] = useState<MenuItemNode | null>(null);
  const toast = useToast();

  async function handleReorder(parentId: string | null, ids: string[]) {
    setItems((current) => reorderBranch(current, parentId, ids));
    const result = await reorderMenuItemsForLevel({ menuId, parentId, ids });
    // No reload here, unlike the three below: `items` was already corrected
    // above, locally, before the request even went out — there is nothing
    // stale left for a reload to fix, and reordering is the one operation
    // frequent enough that it is worth not paying for one.
    if (!result.ok) toast(result.error, "error");
  }

  async function handleMove(itemId: string, newParentId: string | null) {
    const result = await moveMenuItem({ id: itemId, parentId: newParentId });
    // `router.refresh()` would re-fetch this route's server props, but
    // `items` is this component's own state, seeded from the `tree` prop only
    // once on mount — a refreshed prop an already-mounted component never
    // reads again (the same issue the pages/posts `RevisionsPanel`s have for
    // a restore, fixed there the same way). A stale tree here is not just a
    // display glitch: the next reorder this screen sends is computed from
    // whatever it is currently showing.
    if (result.ok) window.location.reload();
    else toast(result.error, "error");
  }

  async function handleDelete(item: MenuItemNode) {
    const result = await removeMenuItem({ id: item.id });
    setRemoveTarget(null);
    if (result.ok) window.location.reload();
    else toast(result.error, "error");
  }

  async function handleSubmit(values: MenuItemFormValues) {
    if (dialog?.mode === "edit") return await saveMenuItem({ id: dialog.item.id, ...values });
    return await addMenuItem({
      menuId,
      parentId: dialog?.mode === "create" ? dialog.parentId : null,
      ...values,
    });
  }

  const dialogInitial: MenuItemDialogInitial | null =
    dialog?.mode === "edit"
      ? {
          label: dialog.item.label,
          link: dialog.item.link,
          description: dialog.item.description,
          icon: dialog.item.icon,
          isVisible: dialog.item.isVisible,
        }
      : null;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h3 text-ink">{menuName}</h2>
          <Button
            type="button"
            icon="plus"
            size="sm"
            onClick={() => setDialog({ mode: "create", parentId: null })}
          >
            Add item
          </Button>
        </div>

        {items.length === 0 ? (
          <EmptyState
            title="No items yet"
            description={`Add the first item to "${menuName}."`}
            icon="menu"
          />
        ) : (
          <SortableList
            items={items}
            label={`${menuName}, top level`}
            onReorder={(ids) => void handleReorder(null, ids)}
            renderItem={(item) => (
              <TopLevelItem
                item={item}
                siblings={items}
                onEdit={() => setDialog({ mode: "edit", item })}
                onDelete={() => setRemoveTarget(item)}
                onAddChild={() => setDialog({ mode: "create", parentId: item.id })}
                onMove={(parentId) => void handleMove(item.id, parentId)}
                onReorderChildren={(ids) => void handleReorder(item.id, ids)}
                onEditChild={(child) => setDialog({ mode: "edit", item: child })}
                onDeleteChild={(child) => setRemoveTarget(child)}
                onMoveChild={(child, parentId) => void handleMove(child.id, parentId)}
              />
            )}
          />
        )}
      </div>

      <MenuPreview items={items} linkIndex={linkIndex} />

      {dialog ? (
        <MenuItemDialog
          key={dialog.mode === "edit" ? dialog.item.id : `new-${dialog.parentId ?? "top"}`}
          title={dialog.mode === "edit" ? "Edit menu item" : "Add menu item"}
          initial={dialogInitial}
          onSubmit={handleSubmit}
          onSaved={() => {
            setDialog(null);
            // Same reasoning as `handleMove`/`handleDelete` above: `items`
            // would otherwise keep showing this screen's state from before
            // the add or edit just saved.
            window.location.reload();
          }}
          onClose={() => setDialog(null)}
        />
      ) : null}

      {removeTarget ? (
        <Dialog
          open
          onClose={() => setRemoveTarget(null)}
          title="Remove this menu item?"
          description={
            removeTarget.children.length > 0
              ? `"${removeTarget.label}" and its ${removeTarget.children.length} child item(s) will be removed.`
              : `"${removeTarget.label}" will be removed.`
          }
          size="sm"
          footer={
            <div className="flex items-center gap-3">
              <Button type="button" onClick={() => void handleDelete(removeTarget)}>
                Remove
              </Button>
              <Button type="button" variant="ghost" onClick={() => setRemoveTarget(null)}>
                Cancel
              </Button>
            </div>
          }
        >
          <p className="text-sm text-ink-2">
            This takes effect immediately — the public site updates on its next read.
          </p>
        </Dialog>
      ) : null}
    </div>
  );
}

/** A short, non-throwing summary for a row — the full resolution (and its possible dead link) is `MenuPreview`'s job. */
function linkSummary(link: MenuLink): string {
  switch (link.kind) {
    case "none":
      return "Opens a panel";
    case "page":
      return link.pageId ? "A page" : "No page chosen yet";
    case "post":
      return link.postId ? "A blog post" : "No post chosen yet";
    case "file":
      return link.mediaId ? "A file" : "No file chosen yet";
    case "url":
      return link.href || "No address set";
    case "anchor":
      return `Jumps to #${link.anchor}`;
    case "popup":
      return `Opens the "${link.popup}" popup`;
  }
}

function TopLevelItem({
  item,
  siblings,
  onEdit,
  onDelete,
  onAddChild,
  onMove,
  onReorderChildren,
  onEditChild,
  onDeleteChild,
  onMoveChild,
}: {
  item: MenuItemNode;
  siblings: readonly MenuItemNode[];
  onEdit: () => void;
  onDelete: () => void;
  onAddChild: () => void;
  onMove: (parentId: string | null) => void;
  onReorderChildren: (ids: string[]) => void;
  onEditChild: (child: MenuItemNode) => void;
  onDeleteChild: (child: MenuItemNode) => void;
  onMoveChild: (child: MenuItemNode, parentId: string | null) => void;
}) {
  const parentOptions = siblings.filter((candidate) => candidate.id !== item.id);

  return (
    <div className="flex flex-col gap-3">
      <ItemRow
        item={item}
        parentOptions={parentOptions}
        currentParentId={null}
        onEdit={onEdit}
        onDelete={onDelete}
        onMove={onMove}
        trailing={
          <button
            type="button"
            onClick={onAddChild}
            className="flex items-center gap-1 rounded-xs px-2 py-1.5 text-xs font-medium text-ink-2 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink"
          >
            <Icon name="plus" size="sm" decorative />
            Add child
          </button>
        }
      />

      {item.children.length > 0 ? (
        <div className="ms-8 flex flex-col gap-2 border-s border-rule ps-4">
          <SortableList
            items={item.children}
            label={`Children of "${item.label}"`}
            onReorder={onReorderChildren}
            renderItem={(child) => (
              <ItemRow
                item={child}
                parentOptions={parentOptions}
                currentParentId={item.id}
                onEdit={() => onEditChild(child)}
                onDelete={() => onDeleteChild(child)}
                onMove={(parentId) => onMoveChild(child, parentId)}
              />
            )}
          />
        </div>
      ) : null}
    </div>
  );
}

function ItemRow({
  item,
  parentOptions,
  currentParentId,
  onEdit,
  onDelete,
  onMove,
  trailing,
}: {
  item: MenuItemNode;
  /** Valid re-parent targets — top-level items only, excluding this one. */
  parentOptions: readonly MenuItemNode[];
  currentParentId: string | null;
  onEdit: () => void;
  onDelete: () => void;
  onMove: (parentId: string | null) => void;
  trailing?: React.ReactNode;
}) {
  const icon = iconOrFallback(item.icon);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {icon ? <Icon name={icon} size="sm" decorative className="shrink-0 text-ink-3" /> : null}
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium text-ink">
            {item.label}
            {!item.isVisible ? (
              <span className="ms-2 rounded-xs bg-paper-2 px-1.5 py-0.5 text-xs font-normal text-ink-3">
                Hidden
              </span>
            ) : null}
          </span>
          <span className="truncate text-xs text-ink-3">{linkSummary(item.link)}</span>
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {parentOptions.length > 0 ? (
          <label className="flex items-center gap-1.5 text-xs text-ink-3">
            Parent
            <Select
              aria-label={`Parent of "${item.label}"`}
              value={currentParentId ?? ""}
              onChange={(event) => onMove(event.target.value || null)}
              className="h-9 w-auto text-xs"
            >
              <option value="">Top level</option>
              {parentOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </Select>
          </label>
        ) : null}

        {trailing}

        <button
          type="button"
          aria-label={`Edit "${item.label}"`}
          onClick={onEdit}
          className="rounded-xs p-1.5 text-ink-3 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink"
        >
          <Icon name="edit" size="sm" decorative />
        </button>
        <button
          type="button"
          aria-label={`Remove "${item.label}"`}
          onClick={onDelete}
          className="rounded-xs p-1.5 text-ink-3 transition-colors duration-(--dur-fast) hover:bg-danger/10 hover:text-danger"
        >
          <Icon name="trash" size="sm" decorative />
        </button>
      </div>
    </div>
  );
}

/**
 * A plain nested list of what the draft tree resolves to — not the real
 * `Header`, which needs settings, CTAs and the rest of the public layout's
 * context to render at all (the approved plan's own call). Clearly labelled
 * so nobody mistakes it for the live header.
 */
function MenuPreview({
  items,
  linkIndex,
}: {
  items: readonly MenuItemNode[];
  linkIndex: LinkIndex;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-h3 text-ink">Preview</h2>
      <p className="text-sm text-ink-2">
        What this menu resolves to right now. Not the live header or footer — those also need
        settings and calls to action this screen does not have.
      </p>
      {items.length === 0 ? (
        <p className="text-sm text-ink-3">Nothing to preview yet.</p>
      ) : (
        <ul className="flex flex-col gap-1 rounded-md border border-rule bg-paper p-4 text-sm">
          {items.map((item) => (
            <PreviewRow key={item.id} item={item} linkIndex={linkIndex} />
          ))}
        </ul>
      )}
    </div>
  );
}

function PreviewRow({
  item,
  linkIndex,
  depth = 0,
}: {
  item: MenuItemNode;
  linkIndex: LinkIndex;
  depth?: number;
}) {
  let destination: string;
  if (item.link.kind === "none") {
    destination = "opens a panel, no destination";
  } else {
    try {
      destination = resolveLink(item.link, linkIndex).href;
    } catch (error) {
      destination = error instanceof UnresolvedLinkError ? "broken link" : "could not resolve";
    }
  }

  return (
    <li className={depth > 0 ? "ms-6" : undefined}>
      <span className={!item.isVisible ? "text-ink-3" : "text-ink"}>{item.label}</span>
      <span className="text-ink-3"> — {destination}</span>
      {item.children.length > 0 ? (
        <ul className="flex flex-col gap-1 pt-1">
          {item.children.map((child) => (
            <PreviewRow key={child.id} item={child} linkIndex={linkIndex} depth={depth + 1} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
