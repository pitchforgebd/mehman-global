import "server-only";

import { z } from "zod";

import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `general` settings group — site identity, licence and tagline.
 *
 * Same field names as `settingsSchema`'s flat top level
 * (`src/content/contract.ts`), which is what lets `loadSettings()` spread
 * this row's data straight into the public object.
 */
const generalSettingsSchema = z.object({
  siteName: z.string().min(1).max(80),
  legalName: z.string().min(1).max(120),
  licenceNumber: z.string().min(1).max(32),
  associations: z.array(z.string().max(40)).max(4).default([]),
  tagline: z.string().max(160),
});

export type GeneralSettings = z.infer<typeof generalSettingsSchema>;

/** `src/content/fixtures/settings.ts`'s own values — today's real identity. */
const DEFAULTS: GeneralSettings = {
  siteName: "Mehman Global Services",
  legalName: "Mehman Global Services Ltd.",
  licenceNumber: "RL-2337",
  associations: ["BAIRA"],
  tagline: "Recruitment, trade testing and deployment from Dhaka",
};

export async function readGeneralSettings(): Promise<GeneralSettings> {
  return readSettingsGroup("general", generalSettingsSchema, DEFAULTS);
}

export async function saveGeneralSettings(
  data: GeneralSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup("general", data, updatedById);
}
