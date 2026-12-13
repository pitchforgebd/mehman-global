"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { removeDocument } from "@/actions/documents";
import {
  SheetGrid,
  rangeOf,
  type CellChange,
  type Selection,
} from "@/components/admin/documents/SheetGrid";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import type { Result } from "@/lib/result";
import { downloadCsv, downloadXlsx } from "@/lib/sheet-file";
import { MARK_COLOURS, SHEET_LIMITS, columnLabel, markKey, type SheetData } from "@/lib/sheets";

/**
 * `/admin/documents/[id]`: one spreadsheet, the same for everyone who opens it.
 *
 * Holds the sheets, the selection, the undo history and the save state, and
 * hands the grid what it needs to draw. Saving sends the whole grid with the
 * version it was opened at; the server refuses if somebody saved in between,
 * and what was typed stays on screen so it can be downloaded rather than lost.
 */
type Patch =
  | { readonly sheet: number; readonly kind: "cells"; readonly before: CellChange[] }
  | { readonly sheet: number; readonly kind: "marks"; readonly before: Record<string, number> };

type Meta = {
  readonly id: string;
  readonly title: string;
  readonly dayLabel: string;
  readonly format: "CSV" | "XLSX";
  readonly originalName: string;
  readonly createdBy: string | null;
  readonly updatedBy: string | null;
  readonly updatedLabel: string;
};

const START: Selection = { anchor: { r: 0, c: 0 }, focus: { r: 0, c: 0 } };

export function DocumentEditor({
  meta,
  initialSheets,
  initialVersion,
  canEdit,
  canDelete,
}: {
  meta: Meta;
  initialSheets: SheetData[];
  initialVersion: number;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const tabsId = useId();
  const [sheets, setSheets] = useState(initialSheets);
  const [active, setActive] = useState(0);
  const [selection, setSelection] = useState<Selection>(START);
  const [version, setVersion] = useState(initialVersion);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<{ message: string; conflict: boolean } | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const history = useRef<Patch[]>([]);

  const sheet = sheets[active] ?? initialSheets[0];
  const range = rangeOf(selection);
  const cellCount = (range.r1 - range.r0 + 1) * (range.c1 - range.c0 + 1);

  // Leaving with unsaved edits asks first. A browser only shows its own
  // wording for this; what matters is that it asks.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!sheet) return null;

  function remember(patch: Patch) {
    history.current.push(patch);
    if (history.current.length > 100) history.current.shift();
  }

  function replaceSheet(index: number, next: SheetData) {
    setSheets((all) => all.map((existing, i) => (i === index ? next : existing)));
    setDirty(true);
  }

  function withCells(base: SheetData, changes: readonly CellChange[]): SheetData {
    const rows = base.rows.slice();
    const copied = new Set<number>();
    for (const { r, c, value } of changes) {
      if (!copied.has(r)) {
        rows[r] = (rows[r] ?? []).slice();
        copied.add(r);
      }
      (rows[r] as string[])[c] = value;
    }
    return { ...base, rows };
  }

  function changeCells(changes: CellChange[]) {
    if (!canEdit || !sheet) return;
    remember({
      sheet: active,
      kind: "cells",
      before: changes.map(({ r, c }) => ({ r, c, value: sheet.rows[r]?.[c] ?? "" })),
    });
    replaceSheet(active, withCells(sheet, changes));
  }

  /** `colour` 0 clears the mark. */
  function mark(colour: number) {
    if (!canEdit || !sheet) return;
    const marks = { ...sheet.marks };
    for (let r = range.r0; r <= range.r1; r++) {
      for (let c = range.c0; c <= range.c1; c++) {
        if (colour === 0) delete marks[markKey(r, c)];
        else marks[markKey(r, c)] = colour;
      }
    }
    remember({ sheet: active, kind: "marks", before: sheet.marks });
    replaceSheet(active, { ...sheet, marks });
  }

  function undo() {
    const patch = history.current.pop();
    if (!patch) return;
    const target = sheets[patch.sheet];
    if (!target) return;
    replaceSheet(
      patch.sheet,
      patch.kind === "cells" ? withCells(target, patch.before) : { ...target, marks: patch.before },
    );
    setActive(patch.sheet);
  }

  function addRow() {
    if (!canEdit || !sheet || sheet.rows.length >= SHEET_LIMITS.maxRows) return;
    const width = sheet.rows[0]?.length ?? 1;
    replaceSheet(active, {
      ...sheet,
      rows: [...sheet.rows, Array.from({ length: width }, () => "")],
    });
    const last = sheet.rows.length;
    setSelection({ anchor: { r: last, c: 0 }, focus: { r: last, c: 0 } });
  }

  function switchTo(index: number) {
    setActive(index);
    setSelection(START);
  }

  async function save() {
    if (!canEdit || saving || !dirty) return;
    setSaving(true);
    setProblem(null);
    try {
      const response = await fetch(`/api/documents/${meta.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version, sheets }),
      });
      const result = (await response.json()) as Result<{ version: number }>;
      if (result.ok) {
        setVersion(result.data.version);
        setDirty(false);
        toast("Saved.");
      } else {
        setProblem({ message: result.error, conflict: response.status === 409 });
      }
    } catch {
      setProblem({
        message: "The save did not reach the server. Your changes are still here; try again.",
        conflict: false,
      });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    const result = await removeDocument({ id: meta.id });
    if (!result.ok) {
      setDeleting(false);
      setConfirmingDelete(false);
      setProblem({ message: result.error, conflict: false });
      return;
    }
    setDirty(false);
    toast(`Deleted “${result.data.title}”.`);
    router.push("/admin/documents");
    router.refresh();
  }

  function onTabKey(event: React.KeyboardEvent, index: number) {
    const next =
      event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : null;
    if (next === null) return;
    event.preventDefault();
    const target = (next + sheets.length) % sheets.length;
    switchTo(target);
    document.getElementById(`${tabsId}-tab-${target}`)?.focus();
  }

  return (
    <div
      className="flex flex-col gap-4"
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
          event.preventDefault();
          void save();
        }
      }}
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-2">
        <Link
          href="/admin/documents"
          onClick={(event) => {
            if (dirty && !window.confirm("You have unsaved changes. Leave without saving?")) {
              event.preventDefault();
            }
          }}
          className="inline-flex items-center gap-1 text-ink underline-offset-4 hover:underline"
        >
          <Icon name="arrowLeft" size="sm" decorative />
          All documents
        </Link>
        <span>{meta.dayLabel}</span>
        <span>
          {meta.format} file “{meta.originalName}”
        </span>
        <span>
          Edited {meta.updatedLabel}
          {meta.updatedBy ? ` by ${meta.updatedBy}` : ""}
        </span>
      </div>

      {problem ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-sm border-l-2 border-danger bg-paper-2 px-4 py-3 text-sm text-ink"
        >
          <span className="min-w-0 flex-1">{problem.message}</span>
          {problem.conflict ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => window.location.reload()}
            >
              Reload their version
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {canEdit ? (
          <>
            <Button
              type="button"
              size="sm"
              icon="check"
              iconPosition="start"
              disabled={!dirty || saving}
              onClick={() => void save()}
            >
              {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
            </Button>
            <span
              role="group"
              aria-label="Mark the selected cells"
              className="flex items-center gap-1"
            >
              {MARK_COLOURS.map((colour) => (
                <button
                  key={colour.id}
                  type="button"
                  onClick={() => mark(colour.id)}
                  aria-label={`Mark ${colour.name.toLowerCase()}`}
                  title={`Mark ${colour.name.toLowerCase()}`}
                  className="size-9 rounded-sm border border-ink/25 hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <span
                    aria-hidden
                    className="mx-auto block size-5 rounded-xs border border-ink/20"
                    style={{ backgroundColor: colour.fill }}
                  />
                </button>
              ))}
              <Button type="button" size="sm" variant="ghost" onClick={() => mark(0)}>
                Clear mark
              </Button>
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              icon="history"
              iconPosition="start"
              onClick={undo}
            >
              Undo
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              icon="plus"
              iconPosition="start"
              onClick={addRow}
            >
              Add row
            </Button>
          </>
        ) : (
          <p className="text-sm text-ink-2">You can view this document but not change it.</p>
        )}
        <span className="ms-auto flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            icon="download"
            iconPosition="start"
            onClick={() => void downloadXlsx(meta.title, sheets)}
          >
            Download XLSX
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            icon="download"
            iconPosition="start"
            onClick={() => downloadCsv(meta.title, sheet)}
          >
            Download CSV
          </Button>
          {canDelete ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              icon="trash"
              iconPosition="start"
              onClick={() => setConfirmingDelete(true)}
            >
              Delete file
            </Button>
          ) : null}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm text-ink-2" aria-live="polite">
          {cellCount === 1
            ? `Cell ${columnLabel(selection.focus.c)}${selection.focus.r + 1}: ${sheet.rows[selection.focus.r]?.[selection.focus.c] || "empty"}`
            : `${cellCount.toLocaleString("en")} cells selected`}
        </p>
        <SheetGrid
          key={active}
          sheet={sheet}
          selection={selection}
          onSelect={setSelection}
          onChange={changeCells}
          onUndo={undo}
          readOnly={!canEdit}
          label={`${meta.title}, sheet ${sheet.name}`}
        />
        <p className="text-sm text-ink-3">
          Arrow keys move, Enter or F2 edits, Escape cancels. Drag or hold Shift to select several
          cells.
        </p>
      </div>

      {sheets.length > 1 ? (
        <div
          role="tablist"
          aria-label="Sheets"
          className="flex flex-wrap gap-1 border-t border-rule pt-3"
        >
          {sheets.map((entry, index) => (
            <button
              key={index}
              id={`${tabsId}-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={index === active}
              tabIndex={index === active ? 0 : -1}
              onClick={() => switchTo(index)}
              onKeyDown={(event) => onTabKey(event, index)}
              className={cx(
                "rounded-sm px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                index === active
                  ? "bg-brand font-medium text-brand-ink"
                  : "text-ink-2 hover:bg-paper-2 hover:text-ink",
              )}
            >
              {entry.name}
            </button>
          ))}
        </div>
      ) : null}

      <Dialog
        open={confirmingDelete}
        onClose={() => (deleting ? undefined : setConfirmingDelete(false))}
        title="Delete this document?"
        description={`“${meta.title}” will be removed for everyone, including its marks. This cannot be undone. Download it first if you may need it.`}
        size="sm"
      >
        <div className="flex items-center gap-3">
          <Button type="button" disabled={deleting} onClick={() => void confirmDelete()}>
            {deleting ? "Deleting…" : "Delete document"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={deleting}
            onClick={() => setConfirmingDelete(false)}
          >
            Cancel
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
