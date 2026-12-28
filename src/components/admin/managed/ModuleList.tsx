"use client";

import { useState } from "react";

import { HiddenPill, Thumb } from "@/components/admin/managed/FormParts";
import { ManagedRows } from "@/components/admin/managed/ManagedRows";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import type { IconName } from "@/icons/registry";
import type { Result } from "@/lib/result";

/** Add button, searchable list and dialogs: one D-168 screen, less its form. */
export function ModuleList<Row extends { readonly id: string; readonly isVisible: boolean }>({
  rows,
  noun,
  empty,
  canEdit,
  canAdd = canEdit,
  nameOf,
  detailOf,
  imageOf,
  icon,
  badgeOf,
  form,
  onReorder,
  onDelete,
}: {
  rows: readonly Row[];
  /** "slide", "category": used in every label. */
  noun: string;
  empty: string;
  canEdit: boolean;
  canAdd?: boolean;
  nameOf: (row: Row) => string;
  detailOf: (row: Row) => string;
  imageOf: (row: Row) => string | null;
  icon: IconName;
  badgeOf?: (row: Row) => string | null;
  /** The form, for an existing row or, with null, a new one. */
  form: (row: Row | null, done: () => void) => React.ReactNode;
  onReorder: (ids: string[]) => Promise<Result<unknown>>;
  onDelete: (id: string) => Promise<Result<unknown>>;
}) {
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      {canAdd ? (
        <div>
          <Button type="button" icon="plus" iconPosition="start" onClick={() => setAdding(true)}>
            Add {noun}
          </Button>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <p className="text-sm text-ink-2">{empty}</p>
      ) : (
        <ManagedRows
          rows={rows}
          label={`Items in display order: ${noun}`}
          canEdit={canEdit}
          nameOf={nameOf}
          searchText={(row) => `${nameOf(row)} ${detailOf(row)}`}
          editTitle={`Edit ${noun}`}
          onReorder={onReorder}
          onDelete={onDelete}
          summary={(row) => {
            const badge = badgeOf?.(row);
            return (
              <div className="flex min-w-0 items-center gap-3">
                <Thumb src={imageOf(row)} icon={icon} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium text-ink">{nameOf(row)}</span>
                  <span className="truncate text-xs text-ink-3">{detailOf(row)}</span>
                </span>
                {badge ? (
                  <span className="shrink-0 rounded-sm bg-paper-2 px-2 py-0.5 text-xs text-ink-2">
                    {badge}
                  </span>
                ) : null}
                {row.isVisible ? null : <HiddenPill />}
              </div>
            );
          }}
          editor={(row, done) => form(row, done)}
        />
      )}

      <Dialog open={adding} onClose={() => setAdding(false)} title={`Add ${noun}`} size="xl">
        {adding ? form(null, () => setAdding(false)) : null}
      </Dialog>
    </div>
  );
}
