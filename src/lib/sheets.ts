import { z } from "zod";

/**
 * The shape of a stored office spreadsheet, shared by the browser and the
 * server.
 *
 * Only values are kept: a number or date from an XLSX is stored as the text it
 * showed, a formula as its last computed value. That is deliberate (D-157) —
 * the screen is for reading, correcting and marking a sheet, and a sheet that
 * stored formulas would need a calculation engine on the shared host.
 *
 * `marks` maps `"row:col"` (both zero-based) to a colour number 1–4. A marked
 * cell and its text are one fact, so they live together and are saved together.
 */

export const SHEET_LIMITS = {
  maxSheets: 10,
  maxRows: 5000,
  maxCols: 60,
  maxCellChars: 2000,
  maxSheetNameChars: 31,
  /** The uploaded file, before it is parsed. */
  maxFileBytes: 2 * 1024 * 1024,
  /** The parsed grid, as JSON. What the database row and the request body hold. */
  maxJsonBytes: 4 * 1024 * 1024,
} as const;

export const MARK_COLOURS = [
  { id: 1, name: "Yellow", fill: "#fff1a8", argb: "FFFFF1A8" },
  { id: 2, name: "Green", fill: "#c9eed0", argb: "FFC9EED0" },
  { id: 3, name: "Blue", fill: "#cfe3fa", argb: "FFCFE3FA" },
  { id: 4, name: "Red", fill: "#f8cfcf", argb: "FFF8CFCF" },
] as const;

export type SheetData = {
  name: string;
  rows: string[][];
  marks: Record<string, number>;
};

export const markKey = (row: number, col: number): string => `${row}:${col}`;

export const sheetSchema = z.strictObject({
  name: z.string().trim().min(1).max(SHEET_LIMITS.maxSheetNameChars),
  rows: z
    .array(z.array(z.string().max(SHEET_LIMITS.maxCellChars)).max(SHEET_LIMITS.maxCols))
    .max(SHEET_LIMITS.maxRows),
  marks: z.record(z.string().regex(/^\d{1,4}:\d{1,2}$/), z.number().int().min(1).max(4)),
});

export const sheetsSchema = z.array(sheetSchema).min(1).max(SHEET_LIMITS.maxSheets);

/** `A`, `B`, … `Z`, `AA` — the label above a column. */
export function columnLabel(index: number): string {
  let label = "";
  let n = index;
  do {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return label;
}

export function columnCount(sheet: Pick<SheetData, "rows">): number {
  let widest = 0;
  for (const row of sheet.rows) if (row.length > widest) widest = row.length;
  return widest;
}

/**
 * Makes every row the same width, drops trailing blank rows and columns, and
 * guarantees there is at least one cell to click on.
 *
 * Done once when a file is read, so the grid never has to ask whether a cell
 * exists. A sheet that is wider or taller than the limits is refused rather
 * than silently cut — a half-loaded payroll sheet is worse than an error.
 */
export function tidySheet(
  name: string,
  rows: string[][],
): { ok: true; sheet: SheetData } | { ok: false; error: string } {
  const trimmed = rows.map((row) => {
    let end = row.length;
    while (end > 0 && (row[end - 1] ?? "") === "") end -= 1;
    return row.slice(0, end);
  });
  while (trimmed.length > 0 && (trimmed[trimmed.length - 1]?.length ?? 0) === 0) trimmed.pop();

  const width = Math.max(1, columnCount({ rows: trimmed }));
  if (trimmed.length > SHEET_LIMITS.maxRows || width > SHEET_LIMITS.maxCols) {
    return {
      ok: false,
      error: `Sheet “${name}” is larger than ${SHEET_LIMITS.maxRows.toLocaleString("en")} rows by ${SHEET_LIMITS.maxCols} columns. Split it into smaller files.`,
    };
  }
  const grid = (trimmed.length > 0 ? trimmed : [[]]).map((row) => {
    const padded = row.map((value) => value.slice(0, SHEET_LIMITS.maxCellChars));
    while (padded.length < width) padded.push("");
    return padded;
  });
  return {
    ok: true,
    sheet: {
      name: name.slice(0, SHEET_LIMITS.maxSheetNameChars) || "Sheet",
      rows: grid,
      marks: {},
    },
  };
}

/** The serialised size the server will check, measured the same way. */
export function sheetsJsonBytes(sheets: readonly SheetData[]): number {
  return new TextEncoder().encode(JSON.stringify(sheets)).length;
}

/** A file name from a title: `Staff list — Dec 2026` → `staff-list-dec-2026`. */
export function fileStem(title: string): string {
  const stem = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return stem.slice(0, 60) || "document";
}
