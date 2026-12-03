import "server-only";

import { z } from "zod";

import { officeSchema, settingsSchema } from "@/content/contract";
import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `contact` settings group — docs/14 Phase 9. Reuses the exact public
 * `contact`/`offices` shapes from `src/content/contract.ts` rather than
 * redeclaring field names, so a renamed field fails to compile here instead
 * of silently keeping its default (Phase 9a's R1).
 *
 * The row holds both: `database.ts`'s `loadSettings()` destructures
 * `{ offices, ...rest }` out of this one row, so the two must stay siblings
 * in storage even though the public contract exposes them as separate
 * top-level fields.
 */
export const contactGroupSchema = settingsSchema.shape.contact.extend({
  offices: z.array(officeSchema).min(1).max(12),
});

export type ContactSettings = z.infer<typeof contactGroupSchema>;

const DEFAULTS: ContactSettings = {
  phone: "",
  email: "info@mehmanglobal.com",
  hours: "",
  offices: [],
};

export async function readContactSettings(): Promise<ContactSettings> {
  return readSettingsGroup("contact", contactGroupSchema, DEFAULTS);
}

export async function writeContactSettings(
  data: ContactSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup("contact", data, updatedById);
}
