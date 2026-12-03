import "server-only";

import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { recordAudit } from "@/server/services/audit";

export type ScheduledPostsResult = { readonly published: number };

/**
 * The `scheduled-posts` cron job — docs/13 section 7, every 5 minutes.
 * 7b's own deferred item: a `SCHEDULED` post whose `publishedAt` has passed
 * needs something to flip it live, since nothing in this project runs an
 * in-process timer (CLAUDE.md non-negotiable 3).
 */
export async function runScheduledPostsCron(now: Date = new Date()): Promise<ScheduledPostsResult> {
  const due = await db.post.findMany({
    where: { status: "SCHEDULED", publishedAt: { lte: now } },
    select: { id: true },
  });

  if (due.length > 0) {
    await db.post.updateMany({
      where: { id: { in: due.map((post) => post.id) } },
      data: { status: "PUBLISHED" },
    });
    await publishContent(["posts"]);
  }

  const result: ScheduledPostsResult = { published: due.length };
  await recordAudit({
    actorId: null,
    action: "cron.scheduled_posts",
    summary: `${due.length} post(s) published`,
  });
  return result;
}
