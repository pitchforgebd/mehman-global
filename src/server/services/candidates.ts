import "server-only";

import { ok, type Result } from "@/lib/result";
import { db } from "@/server/db";
import { recordLeadActivity } from "@/server/repositories/lead-activity";
import { insertCandidateApplication } from "@/server/repositories/candidates";
import type { ReceivedFile } from "@/server/storage/private-files";

export type CreateCandidateInput = {
  readonly fullName: string;
  readonly phone: string;
  readonly email: string;
  readonly position: string;
  readonly country: string | null;
  readonly experience: string | null;
  readonly message: string | null;
  /** Already uploaded — the caller ran `uploadProblem`/`receiveUpload` first. */
  readonly cv: ReceivedFile;
  readonly ipHash: string | null;
  readonly source: "cv-form" | "cv-popup";
};

export type CreatedCandidate = { readonly id: string };

/**
 * The Quick CV popup and the full Candidate CV form — docs/10 section 3
 * step 4.
 *
 * `CandidateApplication.cvFileId` is required and `PrivateFile.ownerId` is
 * required too, each pointing at the other's row — so neither can be
 * created first with the real id of the other already in hand. The
 * `PrivateFile` is created with a placeholder `ownerId`, then corrected once
 * the candidate row exists, all inside the one transaction so nothing public
 * ever reads the placeholder.
 */
export async function createCandidateApplication(
  input: CreateCandidateInput,
): Promise<Result<CreatedCandidate>> {
  const created = await db.$transaction(async (tx) => {
    const file = await tx.privateFile.create({
      data: {
        path: input.cv.path,
        mime: input.cv.mime,
        sizeBytes: input.cv.sizeBytes,
        checksum: input.cv.checksum,
        ownerType: "candidate",
        ownerId: "pending",
        purpose: "cv",
      },
    });

    const candidate = await insertCandidateApplication(tx, {
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      position: input.position,
      country: input.country,
      experience: input.experience,
      message: input.message,
      cvFileId: file.id,
      ipHash: input.ipHash,
      source: input.source,
    });

    await tx.privateFile.update({ where: { id: file.id }, data: { ownerId: candidate.id } });

    await recordLeadActivity(
      { leadType: "candidate", leadId: candidate.id, action: "created" },
      tx,
    );

    return candidate;
  });

  return ok({ id: created.id });
}
