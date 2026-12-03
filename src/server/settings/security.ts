import "server-only";

import { z } from "zod";

import { db } from "@/server/db";

/**
 * The security settings group — docs/06 section 3, docs/07 section 2.
 *
 * Phase 9 builds the screen that edits this; Phase 5 needs the one value that
 * decides whether a role must use a second factor, and it reads it from the
 * same row that screen will write.
 *
 * **Every role is off by default** (D-096). docs/07 enforces 2FA for Super
 * Admin and Admin; the owner asked for it built but not forced, so the default
 * is empty and the switch is theirs. A default that locks the owner out of
 * their own site behind a phone they have not set up yet is not a safe default,
 * it is a support call.
 */
export const securitySettingsSchema = z.object({
  /** Role names that must complete a second factor. Names, not ids: a role can
      be renamed in Phase 6 and the id would then say nothing to a reader. */
  twoFactorRequiredRoles: z.array(z.string()).default([]),
});

export type SecuritySettings = z.infer<typeof securitySettingsSchema>;

const DEFAULTS: SecuritySettings = { twoFactorRequiredRoles: [] };

/**
 * Read the group, falling back to the defaults.
 *
 * Not cached. It is one primary-key read on a path that is already doing a
 * password hash, and a cached copy of a security setting is a security setting
 * that stays wrong for as long as the cache lives.
 */
export async function readSecuritySettings(): Promise<SecuritySettings> {
  const row = await db.siteSetting.findUnique({ where: { group: "security" } });
  if (!row) return DEFAULTS;

  const parsed = securitySettingsSchema.safeParse(row.data);
  if (!parsed.success) {
    console.error("[settings] the security row does not validate; using defaults");
    return DEFAULTS;
  }
  return parsed.data;
}

export async function twoFactorRequiredFor(roleName: string): Promise<boolean> {
  const settings = await readSecuritySettings();
  return settings.twoFactorRequiredRoles.includes(roleName);
}

/**
 * Save the group — Phase 9a gives this screen a writer; the reader and the
 * defaults above are untouched, so an existing row and every role that
 * predates this phase keep behaving exactly as they did.
 *
 * Not routed through `src/server/settings/repo.ts`'s generic helper: this
 * file's own `readSecuritySettings` deliberately stays uncached and
 * independent (it runs on every sign-in), and duplicating that one write
 * call here keeps the two functions beside each other rather than splitting
 * this group's logic across two files.
 */
export async function writeSecuritySettings(
  data: SecuritySettings,
  updatedById: string | null,
): Promise<void> {
  await db.siteSetting.upsert({
    where: { group: "security" },
    create: { group: "security", data: data, updatedById },
    update: { data: data, updatedById },
  });
}
