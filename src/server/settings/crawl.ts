import "server-only";

import { z } from "zod";

import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `crawl` settings group — docs/14 Phase 9b-1, docs/08 section B6.
 *
 * Exactly `crawlSchema`'s shape in `src/content/contract.ts`. Shape
 * validation for `robotsExtraRules` (each line a real robots.txt directive)
 * is on the write side (`src/actions/settings-crawl.ts`), not here — this
 * module only reads and writes the row, same split as every other group's
 * contrast/shape check.
 */
const crawlSettingsSchema = z.object({
  robotsExtraRules: z.string().max(2000).default(""),
  discourageIndexing: z.boolean().default(false),
  llmsTxtEnabled: z.boolean().default(false),
  llmsTxtIntro: z.string().max(500).default(""),
});

export type CrawlSettings = z.infer<typeof crawlSettingsSchema>;

const DEFAULTS: CrawlSettings = {
  robotsExtraRules: "",
  discourageIndexing: false,
  llmsTxtEnabled: false,
  llmsTxtIntro: "",
};

export async function readCrawlSettings(): Promise<CrawlSettings> {
  return readSettingsGroup("crawl", crawlSettingsSchema, DEFAULTS);
}

export async function saveCrawlSettings(
  data: CrawlSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup("crawl", data, updatedById);
}
