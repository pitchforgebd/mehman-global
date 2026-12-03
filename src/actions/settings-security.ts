"use server";

import { z } from "zod";

import { ok, type Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { writeSecuritySettings } from "@/server/settings/security";

/**
 * The Security settings screen's action — docs/14 Phase 9a, D-096.
 *
 * No `publishContent` call: this group has no public shape, same as `smtp`
 * and `forms`. `settings.security:manage` is deliberately excluded from the
 * Admin role's default grant (`src/server/auth/permissions.ts`) — only
 * Super Admin can toggle who else needs a second factor.
 */
const securityFormSchema = z.strictObject({
  twoFactorRequiredRoles: z.array(z.string().min(1)).max(50),
});

export type SavedSecuritySettings = { readonly roleCount: number };

export const saveSecuritySettings = createAction<typeof securityFormSchema, SavedSecuritySettings>({
  access: "settings.security:manage",
  schema: securityFormSchema,
  audit: ({ data }) => ({
    action: "settings.security_updated",
    entityType: "site_setting",
    entityId: "security",
    summary: `${data.roleCount} role(s) require 2FA`,
  }),
  handler: async ({ input, user }): Promise<Result<SavedSecuritySettings>> => {
    await writeSecuritySettings(
      { twoFactorRequiredRoles: input.twoFactorRequiredRoles },
      user?.id ?? null,
    );
    return ok({ roleCount: input.twoFactorRequiredRoles.length });
  },
});

/* ── form action ───────────────────────────────────────────────────────── */

export type FormState = {
  readonly error?: string;
  readonly fieldErrors?: Record<string, string[]>;
  readonly notice?: string;
} | null;

function stateFrom(result: Result<unknown>): FormState {
  if (result.ok) return null;
  return {
    error: result.error,
    ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
  };
}

export async function saveSecuritySettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const twoFactorRequiredRoles = form
    .getAll("twoFactorRequiredRoles")
    .filter((value): value is string => typeof value === "string" && value.length > 0);

  const result = await saveSecuritySettings({ twoFactorRequiredRoles });
  return result.ok ? { notice: "Security settings saved." } : stateFrom(result);
}
