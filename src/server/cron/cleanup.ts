import "server-only";

import { db } from "@/server/db";
import { deleteStored } from "@/server/storage/files";
import { recordAudit } from "@/server/services/audit";

/**
 * The `cleanup` cron job — docs/13 section 7, daily at 03:15. Exact
 * thresholds are pinned in Phase 8b's plan: `Session`/`AuthToken` past
 * expiry, `RateLimit` windows a day old, `NotFoundLog` past 90 days,
 * spam-marked leads past 30 days (files and activity first, since neither
 * relation cascades), and page/post revisions beyond the latest 30 — never
 * a page's own `publishedRevisionId`. `AuditLog` is untouched; its pruning
 * is reserved for Phase 9.
 */
const SPAM_RETENTION_DAYS = 30;
const NOT_FOUND_RETENTION_DAYS = 90;
const RATE_LIMIT_RETENTION_DAYS = 1;
const REVISIONS_KEPT = 30;

function daysAgo(days: number, now: Date): Date {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

async function deleteFilesAndActivity(
  leadType: "inquiry" | "job_order" | "candidate",
  ids: readonly string[],
): Promise<void> {
  if (ids.length === 0) return;

  const files = await db.privateFile.findMany({
    where: { ownerType: leadType, ownerId: { in: [...ids] } },
    select: { path: true },
  });
  for (const file of files) await deleteStored("private", file.path);

  await db.privateFile.deleteMany({ where: { ownerType: leadType, ownerId: { in: [...ids] } } });
  await db.leadActivity.deleteMany({ where: { leadType, leadId: { in: [...ids] } } });
}

async function pruneSpamInquiries(cutoff: Date): Promise<number> {
  const rows = await db.inquiry.findMany({
    where: { status: "SPAM", updatedAt: { lt: cutoff } },
    select: { id: true },
  });
  const ids = rows.map((row) => row.id);
  await deleteFilesAndActivity("inquiry", ids);
  if (ids.length) await db.inquiry.deleteMany({ where: { id: { in: ids } } });
  return ids.length;
}

async function pruneSpamJobOrders(cutoff: Date): Promise<number> {
  const rows = await db.jobOrder.findMany({
    where: { status: "SPAM", updatedAt: { lt: cutoff } },
    select: { id: true },
  });
  const ids = rows.map((row) => row.id);
  await deleteFilesAndActivity("job_order", ids);
  if (ids.length) {
    await db.jobOrderItem.deleteMany({ where: { jobOrderId: { in: ids } } });
    await db.jobOrder.deleteMany({ where: { id: { in: ids } } });
  }
  return ids.length;
}

async function pruneSpamCandidates(cutoff: Date): Promise<number> {
  const rows = await db.candidateApplication.findMany({
    where: { status: "SPAM", updatedAt: { lt: cutoff } },
    select: { id: true },
  });
  const ids = rows.map((row) => row.id);
  await deleteFilesAndActivity("candidate", ids);
  if (ids.length) await db.candidateApplication.deleteMany({ where: { id: { in: ids } } });
  return ids.length;
}

/** Beyond the latest `limit` per page, never the one `publishedRevisionId` points at. */
async function prunePageRevisions(limit: number): Promise<number> {
  const pages = await db.page.findMany({ select: { id: true, publishedRevisionId: true } });
  let deleted = 0;

  for (const page of pages) {
    const revisions = await db.pageRevision.findMany({
      where: { pageId: page.id },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    const excess = revisions
      .slice(limit)
      .map((revision) => revision.id)
      .filter((id) => id !== page.publishedRevisionId);
    if (excess.length === 0) continue;

    await db.pageRevision.deleteMany({ where: { id: { in: excess } } });
    deleted += excess.length;
  }

  return deleted;
}

/** Beyond the latest `limit` per post — no live-revision pointer to protect on `Post`. */
async function prunePostRevisions(limit: number): Promise<number> {
  const posts = await db.post.findMany({ select: { id: true } });
  let deleted = 0;

  for (const post of posts) {
    const revisions = await db.postRevision.findMany({
      where: { postId: post.id },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    const excess = revisions.slice(limit).map((revision) => revision.id);
    if (excess.length === 0) continue;

    await db.postRevision.deleteMany({ where: { id: { in: excess } } });
    deleted += excess.length;
  }

  return deleted;
}

export type CleanupResult = {
  readonly sessions: number;
  readonly authTokens: number;
  readonly rateLimits: number;
  readonly notFoundLogs: number;
  readonly spamInquiries: number;
  readonly spamJobOrders: number;
  readonly spamCandidates: number;
  readonly pageRevisions: number;
  readonly postRevisions: number;
};

export async function runCleanupCron(now: Date = new Date()): Promise<CleanupResult> {
  const [sessions, authTokens, rateLimits, notFoundLogs] = await Promise.all([
    db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.authToken.deleteMany({
      where: { OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }] },
    }),
    db.rateLimit.deleteMany({
      where: { windowStart: { lt: daysAgo(RATE_LIMIT_RETENTION_DAYS, now) } },
    }),
    db.notFoundLog.deleteMany({
      where: { lastSeenAt: { lt: daysAgo(NOT_FOUND_RETENTION_DAYS, now) } },
    }),
  ]);

  const spamCutoff = daysAgo(SPAM_RETENTION_DAYS, now);
  const spamInquiries = await pruneSpamInquiries(spamCutoff);
  const spamJobOrders = await pruneSpamJobOrders(spamCutoff);
  const spamCandidates = await pruneSpamCandidates(spamCutoff);

  const pageRevisions = await prunePageRevisions(REVISIONS_KEPT);
  const postRevisions = await prunePostRevisions(REVISIONS_KEPT);

  const result: CleanupResult = {
    sessions: sessions.count,
    authTokens: authTokens.count,
    rateLimits: rateLimits.count,
    notFoundLogs: notFoundLogs.count,
    spamInquiries,
    spamJobOrders,
    spamCandidates,
    pageRevisions,
    postRevisions,
  };

  await recordAudit({
    actorId: null,
    action: "cron.cleanup",
    summary: Object.entries(result)
      .map(([key, value]) => `${key}: ${value}`)
      .join(", "),
  });

  return result;
}
