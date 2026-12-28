import "server-only";

import type { CandidateStatus, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import type { Paged } from "@/server/repositories/audit";

/**
 * The `CandidateApplication` row — the Quick CV popup and the full
 * Candidate CV form (docs/10 section 1), plus the Phase 8b admin list and
 * detail reads.
 */
export type NewCandidateRow = {
  readonly fullName: string;
  readonly phone: string;
  readonly email: string;
  readonly position: string;
  readonly country: string | null;
  /** Where they want to work. */
  readonly preferredCountry: string | null;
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

/* ── Phase 8b: the lead-admin reads ───────────────────────────────────────── */

export type CandidateRow = {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly position: string;
  readonly country: string | null;
  /** Where they want to work. */
  readonly preferredCountry: string | null;
  readonly status: CandidateStatus;
  readonly rating: number | null;
  readonly assignedTo: { readonly id: string; readonly name: string } | null;
  readonly createdAt: Date;
};

export type CandidateQuery = {
  readonly page: number;
  readonly perPage: number;
  readonly status?: CandidateStatus | undefined;
  /** Substring. */
  readonly position?: string | undefined;
  readonly country?: string | undefined;
  /** Substring on name, email or phone. */
  readonly q?: string | undefined;
  readonly assignedToId?: string | undefined;
  readonly createdFrom?: Date | undefined;
  readonly createdTo?: Date | undefined;
};

const LIST_SELECT = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  position: true,
  country: true,
  preferredCountry: true,
  status: true,
  rating: true,
  assignedToId: true,
  createdAt: true,
} satisfies Prisma.CandidateApplicationSelect;

type ListedCandidate = Prisma.CandidateApplicationGetPayload<{ select: typeof LIST_SELECT }>;

/** `CandidateApplication.assignedToId` is a plain column, not a relation (same
 * reason `Post.authorId` isn't one) — names are resolved in a batch, the
 * idiom `src/server/repositories/posts.ts`'s `namesOf` already uses. */
async function namesOf(ids: readonly (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (unique.length === 0) return new Map();

  const users = await db.user.findMany({
    where: { id: { in: unique } },
    select: { id: true, name: true },
  });
  return new Map(users.map((user) => [user.id, user.name]));
}

function rowFrom(candidate: ListedCandidate, names: Map<string, string>): CandidateRow {
  const assigneeName = candidate.assignedToId ? names.get(candidate.assignedToId) : undefined;
  return {
    id: candidate.id,
    fullName: candidate.fullName,
    email: candidate.email,
    phone: candidate.phone,
    position: candidate.position,
    country: candidate.country,
    preferredCountry: candidate.preferredCountry,
    status: candidate.status,
    rating: candidate.rating,
    assignedTo:
      candidate.assignedToId && assigneeName
        ? { id: candidate.assignedToId, name: assigneeName }
        : null,
    createdAt: candidate.createdAt,
  };
}

function whereFrom(query: CandidateQuery): Prisma.CandidateApplicationWhereInput {
  const clauses: Prisma.CandidateApplicationWhereInput[] = [];

  if (query.status) clauses.push({ status: query.status });
  if (query.position) clauses.push({ position: query.position });
  if (query.country) clauses.push({ preferredCountry: query.country });
  if (query.assignedToId) clauses.push({ assignedToId: query.assignedToId });
  if (query.q) {
    clauses.push({
      OR: [
        { fullName: { contains: query.q } },
        { email: { contains: query.q } },
        { phone: { contains: query.q } },
      ],
    });
  }
  if (query.createdFrom) clauses.push({ createdAt: { gte: query.createdFrom } });
  if (query.createdTo) clauses.push({ createdAt: { lte: query.createdTo } });

  return clauses.length > 0 ? { AND: clauses } : {};
}

export async function listCandidates(query: CandidateQuery): Promise<Paged<CandidateRow>> {
  const where = whereFrom(query);
  const page = Math.max(1, query.page);
  const perPage = Math.min(5000, Math.max(1, query.perPage));

  const [rows, total] = await Promise.all([
    db.candidateApplication.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: LIST_SELECT,
    }),
    db.candidateApplication.count({ where }),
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

/** What the list can be filtered by: the trades and countries people applied with. */
export async function listCandidateChoices(): Promise<{ trades: string[]; countries: string[] }> {
  const [trades, countries] = await Promise.all([
    db.candidateApplication.groupBy({ by: ["position"], orderBy: { position: "asc" } }),
    db.candidateApplication.groupBy({
      by: ["preferredCountry"],
      where: { preferredCountry: { not: null } },
      orderBy: { preferredCountry: "asc" },
    }),
  ]);
  return {
    trades: trades.map((row) => row.position),
    countries: countries.flatMap((row) => row.preferredCountry ?? []),
  };
}

export type CandidateDetail = CandidateRow & {
  readonly experience: string | null;
  readonly message: string | null;
  readonly cvFileId: string;
  readonly cvMime: string | null;
  readonly source: string;
  readonly updatedAt: Date;
};

export async function getCandidate(id: string): Promise<CandidateDetail | null> {
  const row = await db.candidateApplication.findUnique({
    where: { id },
    select: {
      ...LIST_SELECT,
      experience: true,
      message: true,
      cvFileId: true,
      source: true,
      updatedAt: true,
    },
  });
  if (!row) return null;

  const cv = await db.privateFile.findUnique({
    where: { id: row.cvFileId },
    select: { mime: true },
  });
  const names = await namesOf([row.assignedToId]);

  return {
    ...rowFrom(row, names),
    experience: row.experience,
    message: row.message,
    cvFileId: row.cvFileId,
    cvMime: cv?.mime ?? null,
    source: row.source,
    updatedAt: row.updatedAt,
  };
}
