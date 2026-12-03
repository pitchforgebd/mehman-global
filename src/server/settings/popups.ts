import "server-only";

import { z } from "zod";

import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `popups` settings group — text only.
 *
 * The dropdown options the forms themselves validate against stay
 * hardcoded (`src/forms/schemas.ts`'s own comment); only the two popups'
 * titles and descriptions become admin-editable.
 */
const popupsSettingsSchema = z.object({
  jobOrder: z.object({
    title: z.string().min(1).max(120),
    description: z.string().min(1).max(300),
  }),
  cv: z.object({
    title: z.string().min(1).max(120),
    description: z.string().min(1).max(300),
  }),
});

export type PopupsSettings = z.infer<typeof popupsSettingsSchema>;

/** `PopupHost.tsx`'s own hardcoded `COPY` object — today's real text. */
const DEFAULTS: PopupsSettings = {
  jobOrder: {
    title: "Submit a job demand",
    description:
      "Tell us the trades, the headcount and the dates. A coordinator replies within one working day.",
  },
  cv: {
    title: "Submit your CV",
    description:
      "Send your details once. We match them against live demands and call you when there is a test date.",
  },
};

export async function readPopupsSettings(): Promise<PopupsSettings> {
  return readSettingsGroup("popups", popupsSettingsSchema, DEFAULTS);
}

export async function savePopupsSettings(
  data: PopupsSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup("popups", data, updatedById);
}
