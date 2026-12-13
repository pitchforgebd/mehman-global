import { gridToCsv, parseCsvRows } from "@/lib/csv";
import { SHEET_LIMITS, fileStem, sheetsJsonBytes, tidySheet, type SheetData } from "@/lib/sheets";

/**
 * Browser-side file handling for the Documents screens: reading an uploaded
 * CSV or XLSX into sheets, and handing sheets back as a download.
 *
 * Reading happens here, never on the server (D-157): the host does no
 * spreadsheet parsing, and the XLSX reader is only fetched when somebody
 * actually picks an XLSX file.
 */
export type ReadResult =
  | { readonly ok: true; readonly format: "CSV" | "XLSX"; readonly sheets: SheetData[] }
  | { readonly ok: false; readonly error: string };

export async function readSheetFile(file: File): Promise<ReadResult> {
  const lower = file.name.toLowerCase();
  const format = lower.endsWith(".xlsx") ? "XLSX" : lower.endsWith(".csv") ? "CSV" : null;
  if (!format) {
    return {
      ok: false,
      error: "Choose a .csv or .xlsx file. Older .xls files must be saved as .xlsx first.",
    };
  }
  if (file.size === 0) return { ok: false, error: "That file is empty." };
  if (file.size > SHEET_LIMITS.maxFileBytes) {
    return {
      ok: false,
      error: `That file is ${(file.size / 1024 / 1024).toFixed(1)} MB; the limit is ${SHEET_LIMITS.maxFileBytes / 1024 / 1024} MB.`,
    };
  }

  let sheets: SheetData[];
  if (format === "CSV") {
    const tidy = tidySheet(file.name.replace(/\.csv$/i, ""), parseCsvRows(await file.text()));
    if (!tidy.ok) return { ok: false, error: tidy.error };
    sheets = [tidy.sheet];
  } else {
    try {
      const { readXlsx } = await import("@/lib/xlsx");
      sheets = readXlsx(new Uint8Array(await file.arrayBuffer()));
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "That file could not be read.",
      };
    }
  }

  const bytes = sheetsJsonBytes(sheets);
  if (bytes > SHEET_LIMITS.maxJsonBytes) {
    return {
      ok: false,
      error: `That sheet holds ${(bytes / 1024 / 1024).toFixed(1)} MB of text; the limit is ${SHEET_LIMITS.maxJsonBytes / 1024 / 1024} MB. Split it into smaller files.`,
    };
  }
  return { ok: true, format, sheets };
}

function save(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** One sheet as a CSV file. A byte-order mark keeps Excel from mangling Bangla. */
export function downloadCsv(title: string, sheet: SheetData): void {
  save(
    new Blob(["\uFEFF", gridToCsv(sheet.rows)], { type: "text/csv;charset=utf-8" }),
    `${fileStem(title)}.csv`,
  );
}

/** Every sheet as one workbook, marked cells filled in their colour. */
export async function downloadXlsx(title: string, sheets: readonly SheetData[]): Promise<void> {
  const { writeXlsx } = await import("@/lib/xlsx");
  const bytes = writeXlsx(sheets);
  save(
    new Blob([bytes as BlobPart], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `${fileStem(title)}.xlsx`,
  );
}
