import "server-only";

import type { InquiryType, Prisma } from "@/generated/prisma/client";

/**
 * The `Inquiry` row itself — contact, consultation and the quick job-demand
 * popup (docs/10 section 1). Phase 8b's admin list/detail screens will add
 * their own read-side queries here; this pass only needs the one write.
 */
export type NewInquiryRow = {
  readonly type: InquiryType;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly company: string | null;
  readonly subject: string | null;
  readonly service: string | null;
  readonly message: string;
  readonly sourcePath: string | null;
  readonly ipHash: string | null;
  readonly userAgent: string | null;
};

/** Insert only — the caller owns the transaction (`PrivateFile`, `LeadActivity`). */
export async function insertInquiry(
  tx: Prisma.TransactionClient,
  data: NewInquiryRow,
): Promise<{ id: string }> {
  return await tx.inquiry.create({ data, select: { id: true } });
}
