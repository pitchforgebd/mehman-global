import "server-only";

import { z } from "zod";

import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `forms` settings group — docs/14 Phase 9, closing D-112 and the
 * `CV_RETENTION_MONTHS` constant `src/server/cron/retention.ts` has been
 * carrying since Phase 8b, shaped for exactly this read.
 *
 * Server-only: nothing here is part of `src/content`'s public contract, the
 * same split `smtp` and `security` already use.
 *
 * `captchaProvider` picks between the built-in math challenge
 * (`src/server/security/anti-spam.ts`, live since Phase 5) and Cloudflare
 * Turnstile — D-112 is explicit that turning Turnstile on is "adding the
 * setting and one branch in anti-spam.ts, not re-architecting the forms or
 * the six Server Actions that call it"; the Turnstile *keys* live on the
 * Integrations screen, not here.
 *
 * `allowedUploadExtensions` is informational only for this phase: the real
 * gate is `src/forms/schemas.ts`'s `FILE_KINDS` (client-side) and Phase 8's
 * server-side magic-byte check (`src/server/storage/uploads.ts` and
 * similar) — rewiring either to read a runtime setting is a materially
 * larger change than this screen needs to make, and is left for a future
 * phase to pick up deliberately rather than half-done here.
 */
export const formsSettingsSchema = z.object({
  captchaProvider: z.enum(["builtin", "turnstile"]).default("builtin"),
  cvRetentionMonths: z.number().int().min(1).max(120).default(24),
  allowedUploadExtensions: z
    .array(z.string().min(1).max(10))
    .max(20)
    .default(["pdf", "doc", "docx"]),
  /** Overrides every form's admin notification recipient. Falls back to
      `SiteSetting("smtp").fromEmail` when unset (docs/10 section 3 step 8). */
  notificationEmail: z.email().optional(),
});

export type FormsSettings = z.infer<typeof formsSettingsSchema>;

const DEFAULTS: FormsSettings = {
  captchaProvider: "builtin",
  cvRetentionMonths: 24,
  allowedUploadExtensions: ["pdf", "doc", "docx"],
};

export async function readFormsSettings(): Promise<FormsSettings> {
  return readSettingsGroup("forms", formsSettingsSchema, DEFAULTS);
}

export async function writeFormsSettings(
  data: FormsSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup("forms", data, updatedById);
}
