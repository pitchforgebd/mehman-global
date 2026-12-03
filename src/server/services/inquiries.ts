import "server-only";

import { ok, type Result } from "@/lib/result";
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
