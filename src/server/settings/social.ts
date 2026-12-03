import "server-only";

import { z } from "zod";

import { socialSchema } from "@/content/contract";
import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `social` settings group — docs/14 Phase 9.
 *
 * Stored under a `profiles` wrapper key (`database.ts`'s `loadSettings()`
 * reads `group("social").profiles`), reusing `socialSchema` from the public
 * contract rather than redeclaring `network`/`url`.
 */
export const socialGroupSchema = z.object({
  profiles: z.array(socialSchema).max(6),
});

export type SocialSettings = z.infer<typeof socialGroupSchema>;

const DEFAULTS: SocialSettings = { profiles: [] };

export async function readSocialSettings(): Promise<SocialSettings> {
  return readSettingsGroup("social", socialGroupSchema, DEFAULTS);
}

export async function writeSocialSettings(
  data: SocialSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup("social", data, updatedById);
}
