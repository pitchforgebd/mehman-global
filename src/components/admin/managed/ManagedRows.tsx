"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { SortableList } from "@/components/admin/SortableList";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { settled, type Result } from "@/lib/result";

/**
 * The list every dashboard-content screen shares: drag to reorder, edit in a
 * dialog, delete behind a confirmation that names the item.
 *
 * Written once because Videos, Clients and Company documents are the same
 * screen with a different form, and the three places this could go wrong — an
 * optimistic order that is never rolled back, a delete with no confirmation, a
 * dialog that is never closed after a save — are the ones that should not be
 * fixed three times.
 *
 * Reordering is optimistic and saved in the background; on a refused save the list goes back to what the server has.
 */
export function ManagedRows<Row extends { readonly id: string }>({
  rows,
  label,
  canEdit,
  summary,
  nameOf,
  editor,
  editTitle,
  onReorder,
  onDelete,
  searchText,
}: {
  rows: readonly Row[];
  /** Names the list for a screen reader. */
  label: string;
  canEdit: boolean;
  summary: (row: Row) => React.ReactNode;
  nameOf: (row: Row) => string;
  /** The edit form. Call `done()` after a successful save to close the dialog. */
  editor: (row: Row, done: () => void) => React.ReactNode;
  editTitle: string;
  onReorder: (ids: string[]) => Promise<Result<unknown>>;
  onDelete: (id: string) => Promise<Result<unknown>>;
  /** What a search looks through. Given, the list has a search box. */
  searchText?: (row: Row) => string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [order, setOrder] = useState<string[] | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [pending, setPending] = useState(false);
  const [query, setQuery] = useState("");

  // The server's list is the truth; a local order only lasts until the next
  // refresh brings a new `rows`. Dropping it any earlier shows the old order
  // for a moment after a drag.
  const [seen, setSeen] = useState(rows);
  if (rows !== seen) {
    setSeen(rows);
    setOrder(null);
  }
  const byId = new Map(rows.map((row) => [row.id, row]));
  const shown = (order ?? rows.map((row) => row.id))
    .map((id) => byId.get(id))
    .filter((row): row is Row => row !== undefined);

  const wanted = query.trim().toLowerCase();
  const found =
    searchText && wanted
      ? shown.filter((row) => searchText(row).toLowerCase().includes(wanted))
      : shown;

  // A search shows part of the list, and the server refuses an order that does
  // not name every row. So the moved rows take the places the found ones hold,
  // and what the search hides stays exactly where it was.
  function reorderFound(ids: string[]) {
    const places = new Set(found.map((row) => row.id));
    const next = [...ids];
    void reorder(shown.map((row) => (places.has(row.id) ? (next.shift() ?? row.id) : row.id)));
  }

  async function reorder(ids: string[]) {
    setOrder(ids);
    const result = await settled(() => onReorder(ids));
    if (!result.ok) {
      toast(result.error, "error");
      setOrder(null);
      return;
    }
    router.refresh();
  }

  async function confirmDelete() {
    if (!deleting) return;
    setPending(true);
    const result = await settled(() => onDelete(deleting.id));
    setPending(false);
    if (!result.ok) {
      toast(result.error, "error");
      return;
    }
    toast(`Deleted “${nameOf(deleting)}”.`);
    setDeleting(null);
    router.refresh();
  }

  return (
    <>
      {searchText ? (
        <div className="flex flex-wrap items-center gap-3">
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            aria-label="Search this list"
            className="max-w-xs"
          />
          <p role="status" className="text-sm text-ink-3">
            {wanted ? `${found.length} of ${shown.length}` : ""}
          </p>
        </div>
      ) : null}
      {found.length === 0 ? (
        <p className="text-sm text-ink-2">Nothing matches “{query.trim()}”.</p>
      ) : null}
      <SortableList
        items={found}
        label={label}
        onReorder={reorderFound}
        renderItem={(row) => (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">{summary(row)}</div>
            {canEdit ? (
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon="edit"
                  iconPosition="start"
                  onClick={() => setEditing(row)}
                  aria-label={`Edit ${nameOf(row)}`}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon="trash"
                  iconPosition="start"
                  className="hover:text-danger"
                  onClick={() => setDeleting(row)}
                  aria-label={`Delete ${nameOf(row)}`}
                >
                  Delete
                </Button>
              </div>
            ) : null}
          </div>
        )}
      />

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editTitle} size="xl">
        {editing
          ? editor(editing, () => {
              setEditing(null);
              router.refresh();
            })
          : null}
      </Dialog>

      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete “${nameOf(deleting)}”?` : "Delete"}
        description="It disappears from the website straight away. The uploaded file stays in the media library."
        size="sm"
      >
        <div className="flex items-center gap-3">
          <Button type="button" onClick={() => void confirmDelete()} disabled={pending}>
            {pending ? "Deleting…" : "Delete it"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
        </div>
      </Dialog>
    </>
  );
}
