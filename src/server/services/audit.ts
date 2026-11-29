import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { clientIpHash } from "@/server/security/request";

/**
 * The audit log — docs/07, docs/06 section 3.
 *
 * One writer, so that every row has the same shape and nobody invents a field
 * name. From Phase 6 onwards `createAction()` calls this; the auth actions call
 * it directly, because a failed login has no action wrapper around it.
 *
 * The log is append-only by convention: there is no update or delete here, and
 * Phase 9's retention cron is the only thing that removes rows.
 */
export type AuditEntry = {
  /** Null for an anonymous event, which a failed login is. */
  readonly actorId?: string | null;
  /** Dotted and past-tense-ish: `auth.login_failed`, `page.publish`. */
  readonly action: string;
  readonly entityType?: string | null;
  readonly entityId?: string | null;
  readonly summary?: string | null;
  readonly meta?: Record<string, unknown> | null;
};

/**
 * Field names and sub-strings that must never reach the log.
 *
 * `meta` is the field a later phase will pass a form payload into, and a form
 * payload is where a password, a token or an SMTP secret lives. Filtering at
 * the writer is the only place that catches all twenty call sites.
 */
const REDACT = /password|secret|token|totp|recovery|authorization|cookie/i;

function scrub(meta: Record<string, unknown>): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (REDACT.test(key)) {
      safe[key] = "[redacted]";
      continue;
    }
    safe[key] =
      value && typeof value === "object" && !Array.isArray(value)
        ? scrub(value as Record<string, unknown>)
        : value;
  }
  return safe;
}

/**
 * Write one row.
 *
 * **Never throws.** An audit write that fails must not turn a successful
 * publish into an error the editor sees, and it must not roll back the thing
 * that was audited. It is logged to stderr instead, which on cPanel is the
 * Passenger log docs/13 section 10 points at.
 */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        userId: entry.actorId ?? null,
        action: entry.action.slice(0, 80),
        entityType: entry.entityType?.slice(0, 40) ?? null,
        entityId: entry.entityId ?? null,
        summary: entry.summary?.slice(0, 255) ?? null,
        // Spread, because `exactOptionalPropertyTypes` will not take an
        // explicit `undefined` for a Prisma JSON field: the key has to be
        // absent rather than present and empty.
        ...(entry.meta ? { meta: scrub(entry.meta) as Prisma.InputJsonValue } : {}),
        ipHash: await clientIpHash(),
      },
    });
  } catch (error) {
    console.error("[audit] failed to record", entry.action, error);
  }
}
