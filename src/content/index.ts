import { env } from "@/env";
import { fixtureSource } from "@/content/sources/fixtures";
import type { ContentSource, ReadOptions } from "@/content/contract";

/**
 * The active content source — docs/01 section 3.
 *
 * Public pages import `content` and nothing else. Which implementation they get
 * is an environment decision, so Phase 4 turns the database on by changing one
 * variable rather than by editing pages.
 */
function selectSource(): ContentSource {
  if (env.CONTENT_SOURCE === "database") {
    throw new Error(
      "CONTENT_SOURCE=database, but the database source arrives in Phase 4. " +
        "Set CONTENT_SOURCE=fixtures until then.",
    );
  }
  return fixtureSource;
}

export const content: ContentSource = selectSource();

/**
 * The read options every call needs.
 *
 * With fixtures the version is constant: there is nothing to publish, so there
 * is nothing to invalidate. Phase 4 replaces this with the counter read from
 * the database (docs/01 section 4), and because call sites already pass the
 * value through, none of them change.
 */
export function readOptions(): Promise<ReadOptions> {
  return Promise.resolve({ version: 1 });
}

export type { ContentSource } from "@/content/contract";
