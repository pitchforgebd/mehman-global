import "server-only";

import type { Prisma } from "@/generated/prisma/client";

/**
 * The `CandidateApplication` row — the Quick CV popup and the full
 * Candidate CV form (docs/10 section 1). Phase 8b's admin list/detail
 * screens will add their own read-side queries here; this pass only needs
 * the one write.
 */
export type NewCandidateRow = {
  readonly fullName: string;
  readonly phone: string;
  readonly email: string;
  readonly position: string;
  readonly country: string | null;
  readonly experience: string | null;
  readonly message: string | null;
  /** The `PrivateFile` id — required, there is always exactly one CV. */
  readonly cvFileId: string;
  readonly ipHash: string | null;
  /** "cv-form" | "cv-popup". */
  readonly source: string;
};

export async function insertCandidateApplication(
  tx: Prisma.TransactionClient,
  data: NewCandidateRow,
): Promise<{ id: string }> {
  return await tx.candidateApplication.create({ data, select: { id: true } });
}
