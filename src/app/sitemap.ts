import type { MetadataRoute } from "next";

import { content, readOptions } from "@/content";
import { env } from "@/env";

/**
 * Sitemap — docs/08 section A5.
 *
 * `lastModified` only: Google ignores `priority` and `changeFrequency`, and
 * publishing values it ignores invites someone to maintain them.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const opts = await readOptions();
  const entries = await content.listSitemapEntries(opts);

  return entries.map((entry) => ({
    url: `${env.APP_URL}${entry.path}`,
    lastModified: new Date(entry.updatedAt),
    ...(entry.images?.length
      ? { images: entry.images.map((image) => `${env.APP_URL}${image}`) }
      : {}),
  }));
}
