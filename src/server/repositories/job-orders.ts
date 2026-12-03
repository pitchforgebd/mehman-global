import "server-only";

import type { LeadStatus, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import type { Paged } from "@/server/repositories/audit";

/**
 * The `JobOrder` and `JobOrderItem` rows — docs/10 section 1. The write side
 * (`insertJobOrder`/`insertJobOrderItems`) is 8a's; the list/detail reads
 * below are Phase 8b's own admin module.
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

export type JobOrderRow = {
  readonly id: string;
  readonly referenceNo: string;
  readonly companyName: string;
  readonly contactPerson: string;
  readonly country: string;
  readonly totalQuantity: number;
  readonly status: LeadStatus;
  readonly assignedTo: { readonly id: string; readonly name: string } | null;
  readonly createdAt: Date;
};

export type JobOrderQuery = {
  readonly page: number;
  readonly perPage: number;
  readonly status?: LeadStatus | undefined;
  readonly country?: string | undefined;
  /** Matches company name, contact person or email, as a substring. */
  readonly q?: string | undefined;
  readonly assignedToId?: string | undefined;
  readonly createdFrom?: Date | undefined;
  readonly createdTo?: Date | undefined;
};

const LIST_SELECT = {
  id: true,
  referenceNo: true,
  companyName: true,
  contactPerson: true,
  country: true,
  totalQuantity: true,
  status: true,
  assignedToId: true,
  createdAt: true,
} satisfies Prisma.JobOrderSelect;

type ListedJobOrder = Prisma.JobOrderGetPayload<{ select: typeof LIST_SELECT }>;

/** `JobOrder.assignedToId` is a plain column, not a relation — same situation
 * `Post.authorId` is in, resolved the same way. */
async function namesOf(ids: readonly (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (unique.length === 0) return new Map();

  const users = await db.user.findMany({
    where: { id: { in: unique } },
    select: { id: true, name: true },
  });
  return new Map(users.map((user) => [user.id, user.name]));
}

function rowFrom(jobOrder: ListedJobOrder, names: Map<string, string>): JobOrderRow {
  const assignedName = jobOrder.assignedToId ? names.get(jobOrder.assignedToId) : undefined;
  return {
    id: jobOrder.id,
    referenceNo: jobOrder.referenceNo,
    companyName: jobOrder.companyName,
    contactPerson: jobOrder.contactPerson,
    country: jobOrder.country,
    totalQuantity: jobOrder.totalQuantity,
    status: jobOrder.status,
    assignedTo:
      jobOrder.assignedToId && assignedName
        ? { id: jobOrder.assignedToId, name: assignedName }
        : null,
    createdAt: jobOrder.createdAt,
  };
}

function whereFrom(query: JobOrderQuery): Prisma.JobOrderWhereInput {
  const clauses: Prisma.JobOrderWhereInput[] = [];

  if (query.status) clauses.push({ status: query.status });
  if (query.country) clauses.push({ country: query.country });
  if (query.assignedToId) clauses.push({ assignedToId: query.assignedToId });
  if (query.createdFrom) clauses.push({ createdAt: { gte: query.createdFrom } });
  if (query.createdTo) clauses.push({ createdAt: { lte: query.createdTo } });
  if (query.q) {
    clauses.push({
      OR: [
        { companyName: { contains: query.q } },
        { contactPerson: { contains: query.q } },
        { email: { contains: query.q } },
        { referenceNo: { contains: query.q } },
      ],
    });
  }

  return clauses.length > 0 ? { AND: clauses } : {};
}

export async function listJobOrders(query: JobOrderQuery): Promise<Paged<JobOrderRow>> {
  const where = whereFrom(query);
  const page = Math.max(1, query.page);
  const perPage = Math.min(5000, Math.max(1, query.perPage));

  const [rows, total] = await Promise.all([
    db.jobOrder.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: LIST_SELECT,
    }),
    db.jobOrder.count({ where }),
  ]);
  const names = await namesOf(rows.map((row) => row.assignedToId));

  return {
    rows: rows.map((row) => rowFrom(row, names)),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export type JobOrderItemRow = {
  readonly id: string;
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
};

export type JobOrderDetail = {
  readonly id: string;
  readonly referenceNo: string;
  readonly clientReference: string | null;
  readonly companyName: string;
  readonly orderDate: Date;
  readonly country: string;
  readonly city: string | null;
  readonly contactPerson: string;
  readonly email: string;
  readonly phone: string;
  readonly conditions: unknown;
  readonly totalQuantity: number;
  readonly status: LeadStatus;
  readonly assignedTo: { readonly id: string; readonly name: string } | null;
  readonly pdfFileId: string | null;
  readonly items: readonly JobOrderItemRow[];
  readonly createdAt: Date;
  readonly updatedAt: Date;
};

export async function getJobOrder(id: string): Promise<JobOrderDetail | null> {
  const row = await db.jobOrder.findUnique({
    where: { id },
    include: { items: { orderBy: { sortOrder: "asc" } } },
  });
  if (!row) return null;

  const names = row.assignedToId ? await namesOf([row.assignedToId]) : new Map<string, string>();
  const assignedName = row.assignedToId ? names.get(row.assignedToId) : undefined;

  return {
    id: row.id,
    referenceNo: row.referenceNo,
    clientReference: row.clientReference,
    companyName: row.companyName,
    orderDate: row.orderDate,
    country: row.country,
    city: row.city,
    contactPerson: row.contactPerson,
    email: row.email,
    phone: row.phone,
    conditions: row.conditions,
    totalQuantity: row.totalQuantity,
    status: row.status,
    assignedTo:
      row.assignedToId && assignedName ? { id: row.assignedToId, name: assignedName } : null,
    pdfFileId: row.pdfFileId,
    items: row.items.map((item) => ({
      id: item.id,
      category: item.category,
      profession: item.profession,
      quantity: item.quantity,
      salary: item.salary,
      ageRequirement: item.ageRequirement,
      visaProfession: item.visaProfession,
      projectReference: item.projectReference,
      tradeTestCentre: item.tradeTestCentre,
      experience: item.experience,
      visaArrangement: item.visaArrangement,
      deploymentPeriod: item.deploymentPeriod,
      description: item.description,
    })),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
