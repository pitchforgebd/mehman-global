import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";

/**
 * The audit log, as the screen reads it — docs/06 section 3.
 *
 * **The first repository, and the shape the others copy.** A repository is a
 * read model for one admin screen: it owns the query, returns an explicit row
 * type that is not the Prisma model, and never caches. Three rules behind
 * that, each with a reason:
 *
 * - **Explicit row types.** Returning a Prisma row leaks every column to the
 *   client bundle the moment a screen passes it down, including the ones a
 *   screen has no business with. Naming the fields is also how a reader knows
 *   what a list costs.
 * - **Never `"use cache"`.** `src/content/sources/database.ts` caches because
 *   the public site reads published content keyed by a version. An admin list
 *   is per-request, filtered, and session-dependent — docs/15 section 2 is
 *   explicit that session-dependent data is never cached.
 * - **Pagination is a total and a page, not a cursor.** The screens show page
 *   numbers, and a count on an indexed column is cheap at this scale.
 */
export type AuditRow = {
  readonly id: string;
  readonly action: string;
  readonly summary: string | null;
  readonly entityType: string | null;
  readonly entityId: string | null;
  readonly createdAt: Date;
  readonly actor: { readonly id: string; readonly name: string } | null;
};

export type AuditQuery = {
  readonly page: number;
  readonly perPage: number;
  /** Matches the dotted action name, e.g. `auth.` or `media.upload`. */
  readonly action?: string | undefined;
  readonly actorId?: string | undefined;
  readonly entityType?: string | undefined;
  /** Inclusive, as dates rather than instants — the filter is a day picker. */
  readonly from?: Date | undefined;
  readonly to?: Date | undefined;
};

export type Paged<Row> = {
  readonly rows: Row[];
  readonly total: number;
  readonly page: number;
  readonly perPage: number;
  readonly totalPages: number;
};

function whereFrom(query: AuditQuery): Prisma.AuditLogWhereInput {
  return {
    // `startsWith`, so "auth." selects the whole group. The dotted names are a
    // hierarchy and the filter should treat them as one.
    ...(query.action ? { action: { startsWith: query.action } } : {}),
    ...(query.actorId ? { userId: query.actorId } : {}),
    ...(query.entityType ? { entityType: query.entityType } : {}),
    ...(query.from || query.to
      ? {
          createdAt: {
            ...(query.from ? { gte: query.from } : {}),
            // The `to` filter is a day, so it has to include that whole day —
            // `lte: 2026-12-01T00:00:00` would select nothing from the 1st.
            ...(query.to ? { lt: new Date(query.to.getTime() + 24 * 60 * 60 * 1000) } : {}),
          },
        }
      : {}),
  };
}

export async function listAudit(query: AuditQuery): Promise<Paged<AuditRow>> {
  const where = whereFrom(query);
  const page = Math.max(1, query.page);
  const perPage = Math.min(100, Math.max(1, query.perPage));

  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true,
        action: true,
        summary: true,
        entityType: true,
        entityId: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
      },
    }),
    db.auditLog.count({ where }),
  ]);

  return {
    rows: rows.map((row) => ({
      id: row.id,
      action: row.action,
      summary: row.summary,
      entityType: row.entityType,
      entityId: row.entityId,
      createdAt: row.createdAt,
      actor: row.user ? { id: row.user.id, name: row.user.name } : null,
    })),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

/** The most recent events, for the dashboard. */
export async function recentAudit(limit = 10): Promise<AuditRow[]> {
  const { rows } = await listAudit({ page: 1, perPage: limit });
  return rows;
}

/**
 * The distinct action prefixes present, for the filter's select.
 *
 * Built from the data rather than from a hard-coded list, so an action added
 * in a later phase appears in the filter without anyone remembering to add it
 * here. `distinct` on an indexed column over a log this size is cheap.
 */
export async function auditActionGroups(): Promise<string[]> {
  const rows = await db.auditLog.findMany({
    distinct: ["action"],
    select: { action: true },
    orderBy: { action: "asc" },
  });

  const groups = new Set(rows.map((row) => row.action.split(".")[0] ?? row.action));
  return [...groups].sort();
}

/** Everyone who has ever appeared in the log, for the actor filter. */
export async function auditActors(): Promise<{ id: string; name: string }[]> {
  const rows = await db.user.findMany({
    where: { auditLogs: { some: {} } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return rows;
}
