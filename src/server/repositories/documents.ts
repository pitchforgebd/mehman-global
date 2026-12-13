import "server-only";

import type { SheetData } from "@/lib/sheets";
import { db } from "@/server/db";

/**
 * What the Documents screens read.
 *
 * The list never touches the `sheets` column: it can be megabytes, and the
 * list needs only the counts that were written beside it. A document is read
 * whole only when someone opens it.
 */
export type DocumentRow = {
  readonly id: string;
  readonly title: string;
  /** `YYYY-MM-DD`. */
  readonly docDate: string;
  readonly sourceFormat: "CSV" | "XLSX";
  readonly originalName: string;
  readonly sheetCount: number;
  readonly rowCount: number;
  readonly updatedAt: Date;
  readonly updatedByName: string | null;
  readonly createdByName: string | null;
};

async function namesOf(ids: readonly (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => id !== null))];
  if (unique.length === 0) return new Map();
  const users = await db.user.findMany({
    where: { id: { in: unique } },
    select: { id: true, name: true },
  });
  return new Map(users.map((user) => [user.id, user.name]));
}

export const isoDay = (date: Date): string => date.toISOString().slice(0, 10);

export async function listDocuments(): Promise<DocumentRow[]> {
  const rows = await db.sheetDocument.findMany({
    orderBy: [{ docDate: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      title: true,
      docDate: true,
      sourceFormat: true,
      originalName: true,
      sheetCount: true,
      rowCount: true,
      updatedAt: true,
      updatedById: true,
      createdById: true,
    },
  });
  const names = await namesOf(rows.flatMap((row) => [row.updatedById, row.createdById]));
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    docDate: isoDay(row.docDate),
    sourceFormat: row.sourceFormat,
    originalName: row.originalName,
    sheetCount: row.sheetCount,
    rowCount: row.rowCount,
    updatedAt: row.updatedAt,
    updatedByName: row.updatedById ? (names.get(row.updatedById) ?? null) : null,
    createdByName: row.createdById ? (names.get(row.createdById) ?? null) : null,
  }));
}

export type DocumentDetail = DocumentRow & {
  readonly version: number;
  readonly sheets: SheetData[];
};

export async function getDocument(id: string): Promise<DocumentDetail | null> {
  const row = await db.sheetDocument.findUnique({ where: { id } });
  if (!row) return null;
  const names = await namesOf([row.updatedById, row.createdById]);
  return {
    id: row.id,
    title: row.title,
    docDate: isoDay(row.docDate),
    sourceFormat: row.sourceFormat,
    originalName: row.originalName,
    sheetCount: row.sheetCount,
    rowCount: row.rowCount,
    updatedAt: row.updatedAt,
    updatedByName: row.updatedById ? (names.get(row.updatedById) ?? null) : null,
    createdByName: row.createdById ? (names.get(row.createdById) ?? null) : null,
    version: row.version,
    sheets: row.sheets as SheetData[],
  };
}
