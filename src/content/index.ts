import { env } from "@/env";
import { databaseSource } from "@/content/sources/database";
import { fixtureSource } from "@/content/sources/fixtures";
import { getContentVersion } from "@/server/cache/version";
import type { ContentSource, ReadOptions } from "@/content/contract";

/**
 * The active content source — docs/01 section 3.
 *
 * Public pages import `content` and nothing else. Which implementation they get
 * is an environment decision, so Phase 4 turns the database on by changing one
 * variable rather than by editing pages.
 */
function selectSource(): ContentSource {
  return env.CONTENT_SOURCE === "database" ? databaseSource : fixtureSource;
}

export const content: ContentSource = selectSource();

/**
 * The read options every call needs.
 *
 * With fixtures the version is constant: there is nothing to publish, so there
 * is nothing to invalidate. On the database it is the counter from the single
 * `content_version` row, which is what makes a publish visible in every
 * Passenger worker within ~5 s (docs/01 section 4, D-005).
 *
 * Importing the database source is free — its Prisma client is built on first
 * use (D-090) — so this file can reach both and decide at runtime.
 */
const SCHEDULE_BUCKET_MS = 5 * 60 * 1000;

export async function readOptions(): Promise<ReadOptions> {
  // Fixtures stay fully static — no clock read at all, the same as before
  // `scheduleBucket` existed. Reading `Date.now()` unconditionally here broke
  // every build-time static page (the blog posts, the styleguide): Cache
  // Components rejects the clock as an unstable value during prerendering,
  // and fixtures have no `SCHEDULED` concept for the bucket to serve anyway.
  if (env.CONTENT_SOURCE !== "database") return { version: 1, scheduleBucket: 0 };
  return {
    version: await getContentVersion(),
    scheduleBucket: Math.floor(Date.now() / SCHEDULE_BUCKET_MS),
  };
}

export type { ContentSource } from "@/content/contract";
