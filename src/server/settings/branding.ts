import "server-only";

import { z } from "zod";

import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `branding` settings group — docs/09 section 9.
 *
 * Exactly `brandingSchema`'s shape in `src/content/contract.ts`. The colour
 * fields are contrast-checked on the write side (`src/actions/settings-
 * branding.ts`), not here — this module only reads and writes the row.
 */
const brandingSettingsSchema = z.object({
  logoMediaId: z.string().min(1).optional(),
  faviconMediaId: z.string().min(1).optional(),
  appIconMediaId: z.string().min(1).optional(),
  logoScale: z.number().min(50).max(200).default(100),
  primaryColor: z.string().min(1).max(20).optional(),
  accentColor: z.string().min(1).max(20).optional(),
});

export type BrandingSettings = z.infer<typeof brandingSettingsSchema>;

/** Nothing configured yet — the public site's own SVG mark and fixed
    tokens are the fallback (`src/components/site/Logo.tsx`). */
const DEFAULTS: BrandingSettings = { logoScale: 100 };

export async function readBrandingSettings(): Promise<BrandingSettings> {
  return readSettingsGroup("branding", brandingSettingsSchema, DEFAULTS);
}

export async function saveBrandingSettings(
  data: BrandingSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup("branding", data, updatedById);
}
