import "server-only";

import type { CandidateStatus } from "@/generated/prisma/client";
import { fail, ok, type Result } from "@/lib/result";
import { leadReplyEmail } from "@/server/mail/templates/leads";
import { sendLeadReply } from "@/server/services/lead-reply";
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
  readonly preferredCountry?: string | null;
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
      preferredCountry: input.preferredCountry ?? null,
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

/* ── Phase 8b: the lead-admin actions ───────────────────────────────────── */

export type UpdatedCandidate = { readonly id: string; readonly status: CandidateStatus };

export async function updateCandidateStatus(input: {
  readonly id: string;
  readonly status: CandidateStatus;
}): Promise<Result<UpdatedCandidate>> {
  const updated = await db.candidateApplication.update({
    where: { id: input.id },
    data: { status: input.status },
    select: { id: true, status: true },
  });
  await recordLeadActivity({
    leadType: "candidate",
    leadId: input.id,
    action: "status_change",
    body: `New status: ${input.status}`,
  });
  return ok(updated);
}

export async function assignCandidate(input: {
  readonly id: string;
  readonly userId: string | null;
}): Promise<Result<{ id: string }>> {
  await db.candidateApplication.update({
    where: { id: input.id },
    data: { assignedToId: input.userId },
  });
  await recordLeadActivity({
    leadType: "candidate",
    leadId: input.id,
    userId: input.userId,
    action: "assigned",
  });
  return ok({ id: input.id });
}

export async function addCandidateNote(input: {
  readonly id: string;
  readonly userId: string;
  readonly body: string;
}): Promise<Result<{ id: string }>> {
  await recordLeadActivity({
    leadType: "candidate",
    leadId: input.id,
    userId: input.userId,
    action: "note",
    body: input.body,
  });
  return ok({ id: input.id });
}

export async function markCandidateSpam(input: {
  readonly id: string;
}): Promise<Result<{ id: string }>> {
  await db.candidateApplication.update({ where: { id: input.id }, data: { status: "SPAM" } });
  await recordLeadActivity({
    leadType: "candidate",
    leadId: input.id,
    action: "status_change",
    body: "Marked as spam",
  });
  return ok({ id: input.id });
}

export async function replyToCandidate(input: {
  readonly id: string;
  readonly userId: string;
  readonly repliedBy: string;
  readonly body: string;
}): Promise<Result<{ id: string }>> {
  const candidate = await db.candidateApplication.findUnique({
    where: { id: input.id },
    select: { email: true, fullName: true },
  });
  if (!candidate) return fail("This application no longer exists.");

  const sent = await sendLeadReply(
    leadReplyEmail({
      to: candidate.email,
      leadName: candidate.fullName,
      replyBody: input.body,
      repliedBy: input.repliedBy,
      relatedType: "candidate",
      relatedId: input.id,
    }),
  );
  if (!sent.ok) return sent;

  await recordLeadActivity({
    leadType: "candidate",
    leadId: input.id,
    userId: input.userId,
    action: "email_sent",
    body: input.body,
  });
  return ok({ id: input.id });
}

/** `rating` is validated as 1-5 by the action's zod schema, not here. */
export async function rateCandidate(input: {
  readonly id: string;
  readonly userId: string;
  readonly rating: number;
}): Promise<Result<{ id: string }>> {
  await db.candidateApplication.update({
    where: { id: input.id },
    data: { rating: input.rating },
  });
  await recordLeadActivity({
    leadType: "candidate",
    leadId: input.id,
    userId: input.userId,
    action: "note",
    body: `Rated ${input.rating}/5`,
  });
  return ok({ id: input.id });
}
