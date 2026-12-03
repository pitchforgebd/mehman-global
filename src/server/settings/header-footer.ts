import "server-only";

import { z } from "zod";

import { linkValueSchema } from "@/sections/link";
import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `header-footer` settings group — one row, two sections.
 *
 * Nested as `{ headerCtas, footer }`, matching exactly how
 * `src/content/sources/database.ts`'s `loadSettings()` reads this row back
 * out into `settingsSchema`'s separate `headerCtas` and `footer` fields.
 */
const headerFooterSettingsSchema = z.object({
  headerCtas: z.object({
    primary: linkValueSchema,
    secondary: linkValueSchema,
  }),
  footer: z.object({
    ctaTitle: z.string().min(1).max(160),
    ctaDescription: z.string().min(1).max(300),
    companyProfileMediaId: z.string().min(1).optional(),
  }),
});

export type HeaderFooterSettings = z.infer<typeof headerFooterSettingsSchema>;

/** `headerCtaLinks` (`src/content/fixtures/menus.ts`) and the footer's own
    hardcoded CTA band copy (`src/components/site/Footer.tsx`) — today's
    real values, so saving this screen for the first time changes nothing
    until an editor actually edits a field. */
const DEFAULTS: HeaderFooterSettings = {
  headerCtas: {
    primary: { kind: "popup", popup: "job-order", label: "Submit Job Demand", style: "primary" },
    secondary: { kind: "popup", popup: "cv", label: "Submit CV", style: "secondary" },
  },
  footer: {
    ctaTitle: "Have a requirement to fill?",
    ctaDescription:
      "Send the trades and headcount and a coordinator replies within one working day.",
  },
};

export async function readHeaderFooterSettings(): Promise<HeaderFooterSettings> {
  return readSettingsGroup("header-footer", headerFooterSettingsSchema, DEFAULTS);
}

export async function saveHeaderFooterSettings(
  data: HeaderFooterSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup("header-footer", data, updatedById);
}
