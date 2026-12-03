import "server-only";

import { db } from "@/server/db";
import type { LinkIndex } from "@/sections/link";

/**
 * The link index, for the draft preview — Phase 7a Stage 2.
 *
 * `loadLinkIndex` (`src/content/sources/database.ts`) builds the same map but
 * `"use cache"`, keyed to the content version so every public render shares
 * one lookup. The preview route is the one reader that must never be behind
 * that version: it exists to show a page that may not have a version bump
 * yet (a brand-new draft, a section just added), so this is the same query
 * with no cache directive at all, read fresh on every open.
 */
function pathOf(slug: string): string {
  return slug === "" ? "/" : `/${slug}`;
}

export async function getPreviewLinkIndex(): Promise<LinkIndex> {
  const [pages, posts, media] = await Promise.all([
    db.page.findMany({ select: { id: true, slug: true } }),
    db.post.findMany({ select: { id: true, slug: true } }),
    db.media.findMany({ select: { id: true, fileName: true } }),
  ]);

  return {
    pages: {
      ...Object.fromEntries(pages.map((page) => [page.id, pathOf(page.slug)])),
      blog: "/blog",
    },
    posts: Object.fromEntries(posts.map((post) => [post.id, `/blog/${post.slug}`])),
    files: Object.fromEntries(media.map((file) => [file.id, `/media/${file.fileName}`])),
  };
}
