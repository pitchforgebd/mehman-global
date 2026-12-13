import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { SHEET_LIMITS, type SheetData } from "@/lib/sheets";
import { db } from "@/server/db";

/**
 * Writes for the Documents screens.
 *
 * Nothing here publishes: these rows are never public, so there is no content
 * version to bump and no cache to drop.
 */
export type NewDocument = {
  readonly title: string;
  /** `YYYY-MM-DD`. */
  readonly docDate: string;
  readonly sourceFormat: "CSV" | "XLSX";
  readonly originalName: string;
  readonly sheets: SheetData[];
};

const dayToDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

const rowsIn = (sheets: readonly SheetData[]): number =>
  sheets.reduce((total, sheet) => total + sheet.rows.length, 0);

/** Marks that point at a cell the grid no longer has are dropped, not stored. */
function withoutStrayMarks(sheets: readonly SheetData[]): SheetData[] {
  return sheets.map((sheet) => {
    const marks: Record<string, number> = {};
    for (const [key, colour] of Object.entries(sheet.marks)) {
      const [r, c] = key.split(":").map(Number);
      if (
        r !== undefined &&
        c !== undefined &&
        sheet.rows[r] !== undefined &&
        c < (sheet.rows[r]?.length ?? 0)
      ) {
        marks[key] = colour;
      }
    }
    return { ...sheet, marks };
  });
}

function tooBig(sheets: readonly SheetData[]): string | null {
  const bytes = Buffer.byteLength(JSON.stringify(sheets), "utf8");
  return bytes > SHEET_LIMITS.maxJsonBytes
    ? `That is ${(bytes / 1024 / 1024).toFixed(1)} MB once stored; the limit is ${SHEET_LIMITS.maxJsonBytes / 1024 / 1024} MB. Split the file.`
    : null;
}

export async function createDocument(
  input: NewDocument,
  actorId: string,
): Promise<Result<{ id: string }>> {
  const sheets = withoutStrayMarks(input.sheets);
  const problem = tooBig(sheets);
  if (problem) return fail(problem);

  const row = await db.sheetDocument.create({
    data: {
      title: input.title,
      docDate: dayToDate(input.docDate),
      sourceFormat: input.sourceFormat,
      originalName: input.originalName,
      sheets,
      sheetCount: sheets.length,
      rowCount: rowsIn(sheets),
      createdById: actorId,
      updatedById: actorId,
    },
    select: { id: true },
  });
  return ok({ id: row.id });
}

/**
 * Saves a grid, but only if nobody saved since this person opened it.
 *
 * The `where` carries the version, so the check and the write are one
 * statement: two people saving at the same moment cannot both win. The loser
 * is told who saved and when, and keeps what they typed on screen.
 */
export async function saveDocument(
  id: string,
  baseVersion: number,
  inputSheets: SheetData[],
  actorId: string,
): Promise<Result<{ version: number }>> {
  const sheets = withoutStrayMarks(inputSheets);
  const problem = tooBig(sheets);
  if (problem) return fail(problem);

  const written = await db.sheetDocument.updateMany({
    where: { id, version: baseVersion },
    data: {
      sheets,
      sheetCount: sheets.length,
      rowCount: rowsIn(sheets),
      version: baseVersion + 1,
      updatedById: actorId,
    },
  });
  if (written.count === 1) return ok({ version: baseVersion + 1 });

  const current = await db.sheetDocument.findUnique({
    where: { id },
    select: { updatedAt: true, updatedById: true },
  });
  if (!current) return fail("This document was deleted.", { _gone: ["1"] });
  const who = current.updatedById
    ? await db.user.findUnique({ where: { id: current.updatedById }, select: { name: true } })
    : null;
  return fail(
    `${who?.name ?? "Someone else"} saved this document while you were editing it. Download your version if you need it, then reload to see theirs.`,
    { _conflict: ["1"] },
  );
}

export async function deleteDocument(id: string): Promise<Result<{ title: string }>> {
  const row = await db.sheetDocument.findUnique({ where: { id }, select: { title: true } });
  if (!row) return fail("That document no longer exists.");
  await db.sheetDocument.delete({ where: { id } });
  return ok({ title: row.title });
}
