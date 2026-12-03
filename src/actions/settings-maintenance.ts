"use server";

import { z } from "zod";

import { ok, type Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { publishContent } from "@/server/cache/publish";
import { saveMaintenanceSettings } from "@/server/settings/maintenance";

/**
 * The maintenance mode screen's action — docs/06 section 1
 * (`/admin/settings/maintenance`).
 *
 * `access: "system:maintenance"`, not `"settings:manage"` — the one place
 * in Phase 9a where the generic settings permission is deliberately not
 * enough (it is excluded from the Admin role's default grant, alongside
 * `roles:manage` and `settings.security:manage`). The screen itself still
 * opens on `settings:view`, same as every other group.
 */
const maintenanceFormSchema = z.strictObject({
  enabled: z.boolean(),
  message: z.string().trim().max(500),
});

export type SavedMaintenanceSettings = { readonly enabled: boolean };

export const saveMaintenanceSettingsAction = createAction<
  typeof maintenanceFormSchema,
  SavedMaintenanceSettings
>({
  access: "system:maintenance",
  schema: maintenanceFormSchema,
  audit: ({ data }) => ({
    action: "settings.maintenance_updated",
    entityType: "site_setting",
    entityId: "maintenance",
    summary: data.enabled ? "enabled" : "disabled",
  }),
  handler: async ({ input, user }): Promise<Result<SavedMaintenanceSettings>> => {
    await saveMaintenanceSettings(input, user?.id ?? null);
    await publishContent(["settings"]);
    return ok({ enabled: input.enabled });
  },
});

/* ── form action ──────────────────────────────────────────────────────── */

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

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

export async function saveMaintenanceSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await saveMaintenanceSettingsAction({
    enabled: form.get("enabled") === "on",
    message: text(form, "message"),
  });
  return result.ok
    ? { notice: result.data.enabled ? "Maintenance mode is on." : "Maintenance mode is off." }
    : stateFrom(result);
}
