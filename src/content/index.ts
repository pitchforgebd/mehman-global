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
export async function readOptions(): Promise<ReadOptions> {
  if (env.CONTENT_SOURCE !== "database") return { version: 1 };
  return { version: await getContentVersion() };
}

export type { ContentSource } from "@/content/contract";
