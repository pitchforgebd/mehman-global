"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId } from "react";

import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * A reorderable list, for the section list (Phase 7a) and the menu tree
 * (Phase 7b) — docs/04 section 4, docs/06 section 1.
 *
 * A thin wrapper and nothing more: `dnd-kit` already does pointer and
 * keyboard dragging, and the one thing worth writing once is the handle —
 * a real `<button>` with `aria-label`, so a reorder is reachable without a
 * pointer (docs/09 section 9) and announced for what it is rather than
 * guessed from a bare `<div>`.
 *
 * Reports the new order as ids, not as a reordered copy of `items`: the
 * caller already has the items and is the one who knows what "reorder"
 * should do to its own state — write it back, send it to an action, both.
 */
export type SortableListItem = { readonly id: string };

export function SortableList<Item extends SortableListItem>({
  items,
  onReorder,
  renderItem,
  label,
  className,
}: {
  items: readonly Item[];
  onReorder: (ids: string[]) => void;
  renderItem: (item: Item) => React.ReactNode;
  /** Describes the list for a screen reader; visually hidden. */
  label: string;
  className?: string;
}) {
  // dnd-kit numbers its accessibility ids with a module counter, which differs
  // between the server render and the browser and is what produced the
  // hydration warning on every sortable list. A stable `id` replaces it.
  const dndId = useId();
  const sensors = useSensors(
    // A small threshold, so a click on something inside the row (a toggle, a
    // delete button) is not mistaken for the start of a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const from = items.findIndex((item) => item.id === active.id);
    const to = items.findIndex((item) => item.id === over.id);
    if (from === -1 || to === -1) return;

    onReorder(arrayMove([...items], from, to).map((item) => item.id));
  }

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <ul aria-label={label} className={cx("flex flex-col gap-2", className)}>
          {items.map((item) => (
            <Row key={item.id} id={item.id}>
              {renderItem(item)}
            </Row>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function Row({ id, children }: { id: string; children: React.ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cx(
        "flex items-stretch gap-1 rounded-md border border-rule bg-paper",
        isDragging && "opacity-50",
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label="Reorder"
        className={cx(
          "flex w-8 shrink-0 touch-none items-center justify-center rounded-s-md text-ink-3",
          "cursor-grab transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink",
          "active:cursor-grabbing",
        )}
      >
        <Icon name="more" size="sm" decorative />
      </button>
      <div className="min-w-0 flex-1 py-2 pe-3">{children}</div>
    </li>
  );
}
