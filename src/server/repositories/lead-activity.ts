import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";

/**
 * Notes and status history, shared by all three lead types (docs/10 section
 * 6) — one table, one repository, rather than the per-type duplication 8a's
 * three `create*` services each had for their own `"created"` row.
 */
export type LeadType = "inquiry" | "job_order" | "candidate";

export type LeadActivityAction = "note" | "status_change" | "assigned" | "email_sent" | "created";

export type LeadActivityRow = {
  readonly id: string;
  readonly userId: string | null;
  readonly userName: string | null;
  readonly action: LeadActivityAction;
  readonly body: string | null;
  readonly meta: unknown;
  readonly createdAt: Date;
};

export type NewLeadActivity = {
  readonly leadType: LeadType;
  readonly leadId: string;
  readonly userId?: string | null;
  readonly action: LeadActivityAction;
  readonly body?: string | null;
  readonly meta?: Record<string, unknown> | null;
};

/** Takes a transaction client when called from inside one, the ambient client otherwise. */
export async function recordLeadActivity(
  entry: NewLeadActivity,
  client: Prisma.TransactionClient | typeof db = db,
): Promise<void> {
  await client.leadActivity.create({
    data: {
      leadType: entry.leadType,
      leadId: entry.leadId,
      userId: entry.userId ?? null,
      action: entry.action,
      body: entry.body ?? null,
      ...(entry.meta ? { meta: entry.meta as Prisma.InputJsonValue } : {}),
    },
  });
}

/** Oldest first — a timeline reads top to bottom as "what happened, in order." */
export async function listLeadActivity(
  leadType: LeadType,
  leadId: string,
): Promise<LeadActivityRow[]> {
  const rows = await db.leadActivity.findMany({
    where: { leadType, leadId },
    orderBy: { createdAt: "asc" },
    select: { id: true, userId: true, action: true, body: true, meta: true, createdAt: true },
  });
  if (rows.length === 0) return [];

  const userIds = [...new Set(rows.map((row) => row.userId).filter((id): id is string => !!id))];
  const users = userIds.length
    ? await db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } })
    : [];
  const nameOf = new Map(users.map((user) => [user.id, user.name]));

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    userName: row.userId ? (nameOf.get(row.userId) ?? null) : null,
    action: row.action as LeadActivityAction,
    body: row.body,
    meta: row.meta,
    createdAt: row.createdAt,
  }));
}
