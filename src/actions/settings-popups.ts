"use server";

import { z } from "zod";

import { ok, type Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { publishContent } from "@/server/cache/publish";
import { savePopupsSettings } from "@/server/settings/popups";

/**
 * The popups settings screen's action — docs/06 section 1
 * (`/admin/settings/popups`).
 *
 * Text only. The dropdown options the forms validate against stay
 * hardcoded (`src/forms/schemas.ts`'s own comment) — this screen never
 * touches them.
 */
const popupsFormSchema = z.strictObject({
  jobOrderTitle: z.string().trim().min(1).max(120),
  jobOrderDescription: z.string().trim().min(1).max(300),
  cvTitle: z.string().trim().min(1).max(120),
  cvDescription: z.string().trim().min(1).max(300),
});

export type SavedPopupsSettings = { readonly saved: true };

export const savePopupsSettingsAction = createAction<typeof popupsFormSchema, SavedPopupsSettings>({
  access: "settings:manage",
  schema: popupsFormSchema,
  audit: () => ({
    action: "settings.popups_updated",
    entityType: "site_setting",
    entityId: "popups",
  }),
  handler: async ({ input, user }): Promise<Result<SavedPopupsSettings>> => {
    await savePopupsSettings(
      {
        jobOrder: { title: input.jobOrderTitle, description: input.jobOrderDescription },
        cv: { title: input.cvTitle, description: input.cvDescription },
      },
      user?.id ?? null,
    );
    await publishContent(["settings"]);
    return ok({ saved: true });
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

export async function savePopupsSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await savePopupsSettingsAction({
    jobOrderTitle: text(form, "jobOrderTitle"),
    jobOrderDescription: text(form, "jobOrderDescription"),
    cvTitle: text(form, "cvTitle"),
    cvDescription: text(form, "cvDescription"),
  });
  return result.ok ? { notice: "Popup text saved." } : stateFrom(result);
}
