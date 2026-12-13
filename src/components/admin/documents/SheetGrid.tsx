"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { cx } from "@/lib/cx";
import { MARK_COLOURS, columnLabel, markKey, type SheetData } from "@/lib/sheets";

/**
 * The spreadsheet-style table for the Documents screens.
 *
 * One component, used by admin and office staff alike, so what one person marks
 * is exactly what the other sees. It is a real `role="grid"` table: arrow keys
 * move between cells, Enter or F2 (or just typing) edits, Escape cancels, and
 * Tab leaves the grid rather than trapping the keyboard in it.
 *
 * Only the rows near the scroll position are in the DOM (fixed row height, a
 * spacer above and below), so a 5,000-row sheet costs the same as a 40-row one.
 * Every column is rendered: there are at most 60.
 *
 * It owns what is on screen (scroll, the cell being typed into) and nothing
 * else. The grid itself, the selection and the undo history live in the editor
 * above, which is also what the toolbar acts on.
 */
export type Pos = { readonly r: number; readonly c: number };
export type Selection = { readonly anchor: Pos; readonly focus: Pos };
export type CellChange = { readonly r: number; readonly c: number; readonly value: string };

export const ROW_H = 34;
const HEAD_H = 34;
const NUM_W = 56;
const COL_W = 150;
const OVERSCAN = 8;

export function rangeOf(selection: Selection) {
  return {
    r0: Math.min(selection.anchor.r, selection.focus.r),
    r1: Math.max(selection.anchor.r, selection.focus.r),
    c0: Math.min(selection.anchor.c, selection.focus.c),
    c1: Math.max(selection.anchor.c, selection.focus.c),
  };
}

const clamp = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), high);

const at = (pos: Pos): Selection => ({ anchor: pos, focus: pos });

export function SheetGrid({
  sheet,
  selection,
  onSelect,
  onChange,
  onUndo,
  readOnly,
  label,
}: {
  sheet: SheetData;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  onChange: (changes: CellChange[]) => void;
  onUndo: () => void;
  readOnly: boolean;
  label: string;
}) {
  const uid = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const dragging = useRef(false);
  const editingRef = useRef<{ r: number; c: number; draft: string } | null>(null);
  const [editing, setEditingState] = useState<{ r: number; c: number; draft: string } | null>(null);
  const [view, setView] = useState({ top: 0, height: 480 });

  const rows = sheet.rows;
  const cols = rows[0]?.length ?? 1;
  const maxR = rows.length - 1;
  const maxC = cols - 1;
  const { focus } = selection;
  const range = rangeOf(selection);

  function setEditing(next: { r: number; c: number; draft: string } | null) {
    editingRef.current = next;
    setEditingState(next);
  }

  /* ── what is on screen ─────────────────────────────────────────────────── */

  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const measure = () => setView((v) => ({ ...v, height: element.clientHeight }));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Keeps the active cell in view after a keyboard move. The header and the
  // row-number column are sticky, so the visible body starts below and right
  // of them.
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const top = focus.r * ROW_H;
    if (top < element.scrollTop) element.scrollTop = top;
    else if (top + ROW_H + HEAD_H > element.scrollTop + element.clientHeight) {
      element.scrollTop = top + ROW_H + HEAD_H - element.clientHeight;
    }
    const left = focus.c * COL_W;
    if (left < element.scrollLeft) element.scrollLeft = left;
    else if (left + COL_W + NUM_W > element.scrollLeft + element.clientWidth) {
      element.scrollLeft = left + COL_W + NUM_W - element.clientWidth;
    }
  }, [focus.r, focus.c]);

  const first = Math.max(0, Math.floor(view.top / ROW_H) - OVERSCAN);
  const last = Math.min(maxR, Math.ceil((view.top + view.height) / ROW_H) + OVERSCAN);
  const visible: number[] = [];
  for (let r = first; r <= last; r++) visible.push(r);
  const pageRows = Math.max(1, Math.floor((view.height - HEAD_H) / ROW_H) - 1);

  /* ── editing ───────────────────────────────────────────────────────────── */

  function startEdit(draft?: string) {
    if (readOnly) return;
    setEditing({ r: focus.r, c: focus.c, draft: draft ?? rows[focus.r]?.[focus.c] ?? "" });
  }

  /** Ends the edit, keeping what was typed, and optionally moves the active cell. */
  function finish(move: "down" | "up" | "right" | "left" | null) {
    const current = editingRef.current;
    if (!current) return;
    setEditing(null);
    if (current.draft !== (rows[current.r]?.[current.c] ?? "")) {
      onChange([{ r: current.r, c: current.c, value: current.draft }]);
    }
    if (move) {
      const dr = move === "down" ? 1 : move === "up" ? -1 : 0;
      const dc = move === "right" ? 1 : move === "left" ? -1 : 0;
      onSelect(at({ r: clamp(current.r + dr, 0, maxR), c: clamp(current.c + dc, 0, maxC) }));
    }
    table.current?.focus();
  }

  function cancel() {
    if (!editingRef.current) return;
    setEditing(null);
    table.current?.focus();
  }

  function clearRange() {
    const changes: CellChange[] = [];
    for (let r = range.r0; r <= range.r1; r++) {
      for (let c = range.c0; c <= range.c1; c++) {
        if ((rows[r]?.[c] ?? "") !== "") changes.push({ r, c, value: "" });
      }
    }
    if (changes.length > 0) onChange(changes);
  }

  /* ── keyboard ──────────────────────────────────────────────────────────── */

  function onKeyDown(event: React.KeyboardEvent) {
    if (editingRef.current) return;
    const ctrl = event.ctrlKey || event.metaKey;

    const go = (r: number, c: number) => {
      const target = { r: clamp(r, 0, maxR), c: clamp(c, 0, maxC) };
      onSelect(event.shiftKey ? { anchor: selection.anchor, focus: target } : at(target));
      event.preventDefault();
    };

    switch (event.key) {
      case "ArrowDown":
        return go(ctrl ? maxR : focus.r + 1, focus.c);
      case "ArrowUp":
        return go(ctrl ? 0 : focus.r - 1, focus.c);
      case "ArrowRight":
        return go(focus.r, ctrl ? maxC : focus.c + 1);
      case "ArrowLeft":
        return go(focus.r, ctrl ? 0 : focus.c - 1);
      case "PageDown":
        return go(focus.r + pageRows, focus.c);
      case "PageUp":
        return go(focus.r - pageRows, focus.c);
      case "Home":
        return go(ctrl ? 0 : focus.r, 0);
      case "End":
        return go(ctrl ? maxR : focus.r, maxC);
      case "Enter":
      case "F2":
        event.preventDefault();
        return startEdit();
      case "Delete":
      case "Backspace":
        event.preventDefault();
        if (!readOnly) clearRange();
        return;
      case "Escape":
        return onSelect(at(focus));
      default:
    }

    if (ctrl && event.key.toLowerCase() === "a") {
      event.preventDefault();
      onSelect({ anchor: { r: 0, c: 0 }, focus: { r: maxR, c: maxC } });
    } else if (ctrl && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (!readOnly) onUndo();
    } else if (!ctrl && !event.altKey && event.key.length === 1 && !readOnly) {
      // Typing on a selected cell replaces its text, as in any spreadsheet.
      event.preventDefault();
      startEdit(event.key);
    }
  }

  function onCopy(event: React.ClipboardEvent) {
    if (editingRef.current) return;
    const lines: string[] = [];
    for (let r = range.r0; r <= range.r1; r++) {
      lines.push((rows[r] ?? []).slice(range.c0, range.c1 + 1).join("\t"));
    }
    event.clipboardData.setData("text/plain", lines.join("\n"));
    event.preventDefault();
  }

  function onPaste(event: React.ClipboardEvent) {
    if (editingRef.current || readOnly) return;
    const text = event.clipboardData
      .getData("text/plain")
      .replace(/\r\n?/g, "\n")
      .replace(/\n$/, "");
    if (!text) return;
    event.preventDefault();
    const block = text.split("\n").map((line) => line.split("\t"));
    const changes: CellChange[] = [];

    if (block.length === 1 && block[0]?.length === 1) {
      // One value into several cells fills them all, as a spreadsheet does.
      for (let r = range.r0; r <= range.r1; r++) {
        for (let c = range.c0; c <= range.c1; c++) changes.push({ r, c, value: block[0][0] ?? "" });
      }
    } else {
      block.forEach((line, dr) =>
        line.forEach((value, dc) => {
          const r = range.r0 + dr;
          const c = range.c0 + dc;
          if (r <= maxR && c <= maxC) changes.push({ r, c, value });
        }),
      );
    }
    if (changes.length > 0) onChange(changes);
  }

  /* ── mouse ─────────────────────────────────────────────────────────────── */

  function cellAt(target: EventTarget): Pos | null {
    const element = (target as HTMLElement).closest<HTMLElement>("[data-r]");
    if (!element) return null;
    return { r: Number(element.dataset.r), c: Number(element.dataset.c) };
  }

  function onMouseDown(event: React.MouseEvent) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.tagName === "INPUT") return;
    const pos = cellAt(target);
    if (!pos) return;
    event.preventDefault();
    finish(null);
    table.current?.focus();
    dragging.current = true;
    onSelect(event.shiftKey ? { anchor: selection.anchor, focus: pos } : at(pos));
    const stop = () => {
      dragging.current = false;
      window.removeEventListener("mouseup", stop);
    };
    window.addEventListener("mouseup", stop);
  }

  function onMouseOver(event: React.MouseEvent) {
    if (!dragging.current) return;
    const pos = cellAt(event.target);
    if (pos && (pos.r !== focus.r || pos.c !== focus.c)) {
      onSelect({ anchor: selection.anchor, focus: pos });
    }
  }

  function selectColumn(c: number) {
    onSelect({ anchor: { r: 0, c }, focus: { r: maxR, c } });
    table.current?.focus();
  }

  function selectRow(r: number) {
    onSelect({ anchor: { r, c: 0 }, focus: { r, c: maxC } });
    table.current?.focus();
  }

  /* ── render ────────────────────────────────────────────────────────────── */

  const focusId = focus.r >= first && focus.r <= last ? `${uid}-${focus.r}-${focus.c}` : undefined;

  return (
    <div
      ref={scroller}
      onScroll={(event) => {
        // Read first: the updater runs later, when `currentTarget` is gone.
        const top = event.currentTarget.scrollTop;
        setView((v) => ({ ...v, top }));
      }}
      className="relative h-[min(68vh,38rem)] min-h-64 overflow-auto rounded-md border border-rule bg-paper focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand"
    >
      <table
        ref={table}
        role="grid"
        tabIndex={0}
        aria-label={label}
        aria-rowcount={rows.length + 1}
        aria-colcount={cols + 1}
        aria-readonly={readOnly}
        aria-multiselectable
        {...(focusId ? { "aria-activedescendant": focusId } : {})}
        onKeyDown={onKeyDown}
        onCopy={onCopy}
        onPaste={onPaste}
        onMouseDown={onMouseDown}
        onMouseOver={onMouseOver}
        onDoubleClick={(event) => {
          if ((event.target as HTMLElement).tagName !== "INPUT" && cellAt(event.target))
            startEdit();
        }}
        className="border-separate border-spacing-0 text-sm outline-none select-none"
        style={{ tableLayout: "fixed", width: NUM_W + cols * COL_W }}
      >
        <colgroup>
          <col style={{ width: NUM_W }} />
          {Array.from({ length: cols }, (_, c) => (
            <col key={c} style={{ width: COL_W }} />
          ))}
        </colgroup>
        <thead>
          <tr style={{ height: HEAD_H }}>
            <th
              scope="col"
              aria-label="Row number"
              className="sticky top-0 left-0 z-30 border-r border-b border-rule bg-paper-2"
            />
            {Array.from({ length: cols }, (_, c) => (
              <th
                key={c}
                scope="col"
                aria-colindex={c + 2}
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectColumn(c);
                }}
                className={cx(
                  "sticky top-0 z-20 cursor-pointer border-r border-b border-rule bg-paper-2 text-xs font-medium text-ink-2",
                  c >= range.c0 && c <= range.c1 && "bg-rule text-ink",
                )}
              >
                {columnLabel(c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {first > 0 ? (
            <tr role="presentation" aria-hidden style={{ height: first * ROW_H }}>
              <td colSpan={cols + 1} className="p-0" />
            </tr>
          ) : null}
          {visible.map((r) => (
            <tr key={r} aria-rowindex={r + 2} style={{ height: ROW_H }}>
              <th
                scope="row"
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectRow(r);
                }}
                className={cx(
                  "sticky left-0 z-10 cursor-pointer border-r border-b border-rule bg-paper-2 px-2 text-right text-xs font-normal text-ink-2",
                  r >= range.r0 && r <= range.r1 && "bg-rule text-ink",
                )}
              >
                {r + 1}
              </th>
              {Array.from({ length: cols }, (_, c) => {
                const value = rows[r]?.[c] ?? "";
                const mark = sheet.marks[markKey(r, c)];
                const colour = mark ? MARK_COLOURS[mark - 1] : undefined;
                const inRange = r >= range.r0 && r <= range.r1 && c >= range.c0 && c <= range.c1;
                const active = r === focus.r && c === focus.c;
                const isEditing = editing?.r === r && editing.c === c;
                return (
                  <td
                    key={c}
                    id={`${uid}-${r}-${c}`}
                    role="gridcell"
                    aria-colindex={c + 2}
                    aria-selected={inRange}
                    data-r={r}
                    data-c={c}
                    className={cx(
                      "relative cursor-cell overflow-hidden border-r border-b border-rule px-2 text-ink",
                      inRange && !colour && "bg-brand/10",
                    )}
                    style={{
                      ...(colour ? { backgroundColor: colour.fill } : {}),
                      ...(active
                        ? { boxShadow: "inset 0 0 0 2px var(--color-brand)" }
                        : inRange
                          ? { boxShadow: "inset 0 0 0 1px var(--color-brand)" }
                          : {}),
                    }}
                  >
                    {isEditing ? (
                      <input
                        autoFocus
                        aria-label={`${columnLabel(c)}${r + 1}`}
                        value={editing.draft}
                        maxLength={2000}
                        onChange={(event) => setEditing({ r, c, draft: event.target.value })}
                        onFocus={(event) => {
                          const end = event.currentTarget.value.length;
                          event.currentTarget.setSelectionRange(end, end);
                        }}
                        onBlur={() => finish(null)}
                        onKeyDown={(event) => {
                          event.stopPropagation();
                          if (event.key === "Enter") {
                            event.preventDefault();
                            finish(event.shiftKey ? "up" : "down");
                          } else if (event.key === "Tab") {
                            event.preventDefault();
                            finish(event.shiftKey ? "left" : "right");
                          } else if (event.key === "Escape") {
                            event.preventDefault();
                            cancel();
                          }
                        }}
                        className="absolute inset-0 h-full w-full bg-paper px-2 text-sm text-ink outline-2 -outline-offset-2 outline-brand select-text"
                      />
                    ) : (
                      <span className="block truncate">
                        {colour ? <span className="sr-only">{colour.name} mark. </span> : null}
                        {value}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
          {last < maxR ? (
            <tr role="presentation" aria-hidden style={{ height: (maxR - last) * ROW_H }}>
              <td colSpan={cols + 1} className="p-0" />
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
