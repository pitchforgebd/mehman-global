import "server-only";

import type { LeadStatus } from "@/generated/prisma/client";
import { fail, ok, type Result } from "@/lib/result";
import { leadReplyEmail } from "@/server/mail/templates/leads";
import { sendLeadReply } from "@/server/services/lead-reply";
import { db } from "@/server/db";
import { recordLeadActivity } from "@/server/repositories/lead-activity";
import { insertInquiry, type NewInquiryRow } from "@/server/repositories/inquiries";
import type { ReceivedFile } from "@/server/storage/private-files";

/**
 * Contact, consultation and the quick job-demand popup — docs/10 section 3
 * step 4.
 *
 * One transaction: the `Inquiry` row, an optional `PrivateFile` (the quick
 * job-demand attachment; the other two forms never carry one), and the
 * `LeadActivity` that records the lead was created. Nothing here sends an
 * email or touches the filesystem — the caller already turned any upload
 * into a `ReceivedFile` before this runs, and sends mail only after this
 * transaction has committed (docs/10 section 3: a lead is never lost because
 * SMTP, or anything downstream of the database, is down).
 */
export type CreateInquiryInput = NewInquiryRow & {
  readonly attachment: ReceivedFile | null;
};

export type CreatedInquiry = { readonly id: string };

export async function createInquiry(input: CreateInquiryInput): Promise<Result<CreatedInquiry>> {
  const { attachment, ...row } = input;

  const created = await db.$transaction(async (tx) => {
    const inquiry = await insertInquiry(tx, row);

    if (attachment) {
      await tx.privateFile.create({
        data: {
          path: attachment.path,
          mime: attachment.mime,
          sizeBytes: attachment.sizeBytes,
          checksum: attachment.checksum,
          ownerType: "inquiry",
          ownerId: inquiry.id,
          purpose: "attachment",
        },
      });
    }

    await recordLeadActivity({ leadType: "inquiry", leadId: inquiry.id, action: "created" }, tx);

    return inquiry;
  });

  return ok({ id: created.id });
}

/* ── Phase 8b: the lead-admin actions ───────────────────────────────────── */

export type UpdatedInquiry = { readonly id: string; readonly status: LeadStatus };

export async function updateInquiryStatus(input: {
  readonly id: string;
  readonly status: LeadStatus;
}): Promise<Result<UpdatedInquiry>> {
  const updated = await db.inquiry.update({
    where: { id: input.id },
    data: { status: input.status },
    select: { id: true, status: true },
  });
  await recordLeadActivity({
    leadType: "inquiry",
    leadId: input.id,
    action: "status_change",
    body: `New status: ${input.status}`,
  });
  return ok(updated);
}

export async function assignInquiry(input: {
  readonly id: string;
  readonly userId: string | null;
}): Promise<Result<{ id: string }>> {
  await db.inquiry.update({ where: { id: input.id }, data: { assignedToId: input.userId } });
  await recordLeadActivity({
    leadType: "inquiry",
    leadId: input.id,
    userId: input.userId,
    action: "assigned",
  });
  return ok({ id: input.id });
}

export async function addInquiryNote(input: {
  readonly id: string;
  readonly userId: string | null;
  readonly body: string;
}): Promise<Result<{ id: string }>> {
  await recordLeadActivity({
    leadType: "inquiry",
    leadId: input.id,
    userId: input.userId,
    action: "note",
    body: input.body,
  });
  return ok({ id: input.id });
}

export async function markInquirySpam(input: {
  readonly id: string;
}): Promise<Result<{ id: string }>> {
  await db.inquiry.update({ where: { id: input.id }, data: { status: "SPAM" } });
  await recordLeadActivity({
    leadType: "inquiry",
    leadId: input.id,
    action: "status_change",
    body: "Marked as spam",
  });
  return ok({ id: input.id });
}

export async function replyToInquiry(input: {
  readonly id: string;
  readonly userId: string | null;
  readonly repliedBy: string;
  readonly body: string;
}): Promise<Result<{ id: string }>> {
  const inquiry = await db.inquiry.findUnique({
    where: { id: input.id },
    select: { email: true, name: true },
  });
  if (!inquiry) return fail("This inquiry no longer exists.");

  const sent = await sendLeadReply(
    leadReplyEmail({
      to: inquiry.email,
      leadName: inquiry.name,
      replyBody: input.body,
      repliedBy: input.repliedBy,
      relatedType: "inquiry",
      relatedId: input.id,
    }),
  );
  if (!sent.ok) return sent;

  await recordLeadActivity({
    leadType: "inquiry",
    leadId: input.id,
    userId: input.userId,
    action: "email_sent",
    body: input.body,
  });
  return ok({ id: input.id });
}
