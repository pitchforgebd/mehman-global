import "server-only";

import { db } from "@/server/db";

export type LeadFile = { readonly id: string; readonly label: string };

/**
 * The papers a visitor sent with a job demand or a quick one. They were stored
 * from the start and shown nowhere, so nobody could open them (D-176). Their
 * original names are not kept, hence "Document 1".
 */
export async function listLeadFiles(
  ownerType: "job_order" | "inquiry",
  ownerId: string,
): Promise<LeadFile[]> {
  const rows = await db.privateFile.findMany({
    where: { ownerType, ownerId, purpose: "attachment" },
    orderBy: { createdAt: "asc" },
    select: { id: true, mime: true, sizeBytes: true },
  });
  return rows.map((row, index) => ({
    id: row.id,
    label: `Document ${index + 1} (${kindOf(row.mime)}, ${Math.max(1, Math.round(row.sizeBytes / 1024))} KB)`,
  }));
}

function kindOf(mime: string): string {
  if (mime === "application/pdf") return "PDF";
  if (mime.startsWith("image/")) return "picture";
  return "Word";
}
