import "server-only";

import type { Prisma } from "@/generated/prisma/client";

/**
 * The `JobOrder` and `JobOrderItem` rows — docs/10 section 1. Phase 8b's
 * admin list/detail screens will add their own read-side queries here; this
 * pass only needs the writes `createJobOrder` orchestrates.
 */
export type NewJobOrderRow = {
  readonly referenceNo: string;
  readonly clientReference: string | null;
  readonly companyName: string;
  readonly orderDate: Date;
  readonly country: string;
  readonly city: string | null;
  readonly contactPerson: string;
  readonly email: string;
  readonly phone: string;
  readonly conditions: Prisma.InputJsonValue;
  readonly totalQuantity: number;
  readonly ipHash: string | null;
};

export async function insertJobOrder(
  tx: Prisma.TransactionClient,
  data: NewJobOrderRow,
): Promise<{ id: string }> {
  return await tx.jobOrder.create({ data, select: { id: true } });
}

export type NewJobOrderItemRow = {
  readonly category: string;
  readonly profession: string;
  readonly quantity: number;
  readonly salary: string;
  readonly ageRequirement: string | null;
  readonly visaProfession: string | null;
  readonly projectReference: string | null;
  readonly tradeTestCentre: string | null;
  readonly experience: string | null;
  readonly visaArrangement: string | null;
  readonly deploymentPeriod: string | null;
  readonly description: string | null;
  readonly sortOrder: number;
};

export async function insertJobOrderItems(
  tx: Prisma.TransactionClient,
  jobOrderId: string,
  items: readonly NewJobOrderItemRow[],
): Promise<void> {
  if (items.length === 0) return;
  await tx.jobOrderItem.createMany({
    data: items.map((item) => ({ ...item, jobOrderId })),
  });
}
