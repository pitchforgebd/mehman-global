import "server-only";

import { z } from "zod";

import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `maintenance` settings group — docs/14 Phase 9a.
 *
 * Read through the same cached, content-version-tagged `loadSettings()`
 * every other public field is (`src/content/sources/database.ts`); the
 * gate itself lives in `src/app/(site)/site-layout.tsx` (Agent C), not in
 * `proxy.ts`, which makes no database call (docs/15 section 2, D-095).
 */
const maintenanceSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  message: z.string().max(500).default(""),
});

export type MaintenanceSettings = z.infer<typeof maintenanceSettingsSchema>;

const DEFAULTS: MaintenanceSettings = { enabled: false, message: "" };

export async function readMaintenanceSettings(): Promise<MaintenanceSettings> {
  return readSettingsGroup("maintenance", maintenanceSettingsSchema, DEFAULTS);
}

export async function saveMaintenanceSettings(
  data: MaintenanceSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup("maintenance", data, updatedById);
}
