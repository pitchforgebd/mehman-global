import "server-only";

import { revalidateTag } from "next/cache";

import { db } from "@/server/db";

/**
 * What has to happen after anything the public site can see changes —
 * docs/01 section 4, docs/06 section 5, D-005.
 *
 * Two steps, and both are needed for different readers:
 *
 * 1. **Bump `ContentVersion`.** Every public loader is keyed by that number
 *    (`src/content/sources/database.ts`), and Passenger may run several Node
 *    processes with separate in-memory caches. Changing the number changes the
 *    key in all of them at once, which is the only thing that does.
 * 2. **`revalidateTag`.** That drops the entries in *this* process straight
 *    away, so an editor who just saved sees the change on their next request
 *    rather than waiting out the five-second version memo.
 *
 * Doing only the first leaves the editor staring at their own stale page for
 * five seconds; doing only the second leaves every other worker stale for
 * ever. The pair is the whole mechanism.
 */
export const CONTENT_TAGS = ["settings", "menus", "pages", "posts", "media", "managed"] as const;

export type ContentTag = (typeof CONTENT_TAGS)[number];

/**
 * Publish: bump the counter, then invalidate.
 *
 * In that order. The counter is what other processes read, so it must already
 * be new by the time this one serves anything — a request that arrives between
 * the two steps should see the new content, not a cache that was cleared and
 * refilled from the old key.
 */
export async function publishContent(tags: readonly ContentTag[]): Promise<number> {
  const row = await db.contentVersion.update({
    where: { id: 1 },
    data: { version: { increment: 1 } },
    select: { version: true },
  });

  // The second argument is the cache profile to expire, which Cache Components
  // requires: every public loader is `cacheLife("max")`, so that is the one
  // being dropped (docs/01 section 4).
  for (const tag of tags) revalidateTag(tag, "max");
  // The version read itself is memoised for five seconds per process; clearing
  // its tag is what makes this process notice immediately.
  revalidateTag("content-version", "max");

  return row.version;
}
