import "server-only";

import type { InquiryType, LeadStatus, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import type { Paged } from "@/server/repositories/audit";

/**
 * The `Inquiry` row itself — contact, consultation and the quick job-demand
 * popup (docs/10 section 1). The write side (`insertInquiry`) is 8a's; the
 * list/detail reads below are Phase 8b's own admin module.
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

export type InquiryRow = {
  readonly id: string;
  readonly type: InquiryType;
  readonly name: string;
  readonly email: string;
  readonly company: string | null;
  readonly subject: string | null;
  readonly status: LeadStatus;
  readonly assignedTo: { readonly id: string; readonly name: string } | null;
  readonly createdAt: Date;
};

export type InquiryQuery = {
  readonly page: number;
  readonly perPage: number;
  readonly status?: LeadStatus | undefined;
  readonly type?: InquiryType | undefined;
  /** Matches name, email or company, as a substring. */
  readonly q?: string | undefined;
  readonly assignedToId?: string | undefined;
  readonly createdFrom?: Date | undefined;
  readonly createdTo?: Date | undefined;
};

const LIST_SELECT = {
  id: true,
  type: true,
  name: true,
  email: true,
  company: true,
  subject: true,
  status: true,
  assignedToId: true,
  createdAt: true,
} satisfies Prisma.InquirySelect;

type ListedInquiry = Prisma.InquiryGetPayload<{ select: typeof LIST_SELECT }>;

/** `Inquiry.assignedToId` is a plain column, not a relation — same situation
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

function rowFrom(inquiry: ListedInquiry, names: Map<string, string>): InquiryRow {
  const assignedName = inquiry.assignedToId ? names.get(inquiry.assignedToId) : undefined;
  return {
    id: inquiry.id,
    type: inquiry.type,
    name: inquiry.name,
    email: inquiry.email,
    company: inquiry.company,
    subject: inquiry.subject,
    status: inquiry.status,
    assignedTo:
      inquiry.assignedToId && assignedName
        ? { id: inquiry.assignedToId, name: assignedName }
        : null,
    createdAt: inquiry.createdAt,
  };
}

function whereFrom(query: InquiryQuery): Prisma.InquiryWhereInput {
  const clauses: Prisma.InquiryWhereInput[] = [];

  if (query.status) clauses.push({ status: query.status });
  if (query.type) clauses.push({ type: query.type });
  if (query.assignedToId) clauses.push({ assignedToId: query.assignedToId });
  if (query.createdFrom) clauses.push({ createdAt: { gte: query.createdFrom } });
  if (query.createdTo) clauses.push({ createdAt: { lte: query.createdTo } });
  if (query.q) {
    clauses.push({
      OR: [
        { name: { contains: query.q } },
        { email: { contains: query.q } },
        { company: { contains: query.q } },
      ],
    });
  }

  return clauses.length > 0 ? { AND: clauses } : {};
}

export async function listInquiries(query: InquiryQuery): Promise<Paged<InquiryRow>> {
  const where = whereFrom(query);
  const page = Math.max(1, query.page);
  const perPage = Math.min(5000, Math.max(1, query.perPage));

  const [rows, total] = await Promise.all([
    db.inquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: LIST_SELECT,
    }),
    db.inquiry.count({ where }),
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

export type InquiryDetail = {
  readonly id: string;
  readonly type: InquiryType;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly company: string | null;
  readonly subject: string | null;
  readonly service: string | null;
  readonly message: string;
  readonly status: LeadStatus;
  readonly assignedTo: { readonly id: string; readonly name: string } | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
};

export async function getInquiry(id: string): Promise<InquiryDetail | null> {
  const row = await db.inquiry.findUnique({ where: { id } });
  if (!row) return null;

  const names = row.assignedToId ? await namesOf([row.assignedToId]) : new Map<string, string>();
  const assignedName = row.assignedToId ? names.get(row.assignedToId) : undefined;

  return {
    id: row.id,
    type: row.type,
    name: row.name,
    email: row.email,
    phone: row.phone,
    company: row.company,
    subject: row.subject,
    service: row.service,
    message: row.message,
    status: row.status,
    assignedTo:
      row.assignedToId && assignedName ? { id: row.assignedToId, name: assignedName } : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
