import "server-only";

import { z } from "zod";

import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `seo` settings group — docs/08 section B3, docs/14 Phase 9b-2.
 *
 * Exactly `settingsSchema.seo`'s shape in `src/content/contract.ts`
 * (titleTemplate/defaultDescription/ogImage, Phase 9's own per-site
 * defaults, plus twitterHandle/foundingDate/sameAs/defaultLocale added in
 * Stage 1). Shared with `src/content/sources/database.ts`'s `loadSettings`,
 * which reads this same row (`group("seo")`) as part of the combined public
 * read — this module is the write side that screen needed and never had.
 */
const seoSettingsSchema = z.object({
  titleTemplate: z.string().min(1).max(60).default("%s | Mehman Global Services"),
  defaultDescription: z
    .string()
    .min(1)
    .max(200)
    .default(
      "Mehman Global Services recruits, trade-tests and documents workers in Dhaka and mobilises them to employers across the Gulf and Malaysia. Government licence RL-2337.",
    ),
  ogImage: z.string().min(1).optional(),
  twitterHandle: z.string().max(40).optional(),
  foundingDate: z.string().max(20).optional(),
  sameAs: z.array(z.string().max(300)).max(10).default([]),
  defaultLocale: z.string().max(10).default("en_US"),
});

export type SeoSettings = z.infer<typeof seoSettingsSchema>;

const DEFAULTS: SeoSettings = {
  titleTemplate: "%s | Mehman Global Services",
  defaultDescription:
    "Mehman Global Services recruits, trade-tests and documents workers in Dhaka and mobilises them to employers across the Gulf and Malaysia. Government licence RL-2337.",
  sameAs: [],
  defaultLocale: "en_US",
};

export async function readSeoSettings(): Promise<SeoSettings> {
  return readSettingsGroup("seo", seoSettingsSchema, DEFAULTS);
}

export async function saveSeoSettings(
  data: SeoSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup("seo", data, updatedById);
}
