import "server-only";

import { z } from "zod";

import { integrationsPublicSchema } from "@/content/contract";
import { decryptSecret, encryptSecret, isEncrypted } from "@/server/security/crypto";
import { readSettingsGroup, writeSettingsGroup } from "@/server/settings/repo";

/**
 * The `integrations` settings group — docs/14 Phase 9, Risk R8.
 *
 * `integrationsPublicSchema` (the five IDs `src/content/contract.ts` already
 * exposes publicly) is `.extend()`-ed here with the one field that must never
 * reach `PublicSettings`: the Turnstile secret, encrypted at rest exactly
 * like the SMTP password (`src/server/security/crypto.ts`, "blank means keep
 * the current one" on save — same as `settings-email.ts`). This admin-only
 * schema is the only place that secret is ever read in cleartext;
 * `src/content/sources/database.ts`'s `loadSettings()` picks the five public
 * fields out of the same row by name and never parses this schema.
 */
export const integrationsAdminSchema = integrationsPublicSchema.extend({
  /** Stored as `v1:…` — see `crypto.ts`. */
  turnstileSecret: z.string().min(1).optional(),
});

export type IntegrationsSettings = z.infer<typeof integrationsAdminSchema>;

const DEFAULTS: IntegrationsSettings = {};

/**
 * Not cached, for the same reason `readSmtpSettings` is not: one
 * primary-key lookup on a path that is already decrypting a secret, and a
 * cached copy would hold the decrypted value in the cache store.
 */
export async function readIntegrationsSettings(): Promise<IntegrationsSettings> {
  const settings = await readSettingsGroup("integrations", integrationsAdminSchema, DEFAULTS);
  return {
    ...settings,
    ...(settings.turnstileSecret
      ? {
          turnstileSecret: isEncrypted(settings.turnstileSecret)
            ? decryptSecret(settings.turnstileSecret)
            : settings.turnstileSecret,
        }
      : {}),
  };
}

export async function writeIntegrationsSettings(
  data: IntegrationsSettings,
  updatedById: string | null,
): Promise<void> {
  await writeSettingsGroup(
    "integrations",
    {
      ...data,
      ...(data.turnstileSecret ? { turnstileSecret: encryptSecret(data.turnstileSecret) } : {}),
    },
    updatedById,
  );
}
