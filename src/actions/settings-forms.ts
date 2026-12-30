"use server";

import { z } from "zod";

import { fail, ok, type Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { writeFormsSettings } from "@/server/settings/forms";

/**
 * The Forms & anti-spam settings screen's action — docs/14 Phase 9a, D-112.
 *
 * No `publishContent` call: `forms` has no public shape at all, the same
 * split `smtp` and `security` already use.
 */
const formsFormSchema = z.strictObject({
  captchaProvider: z.enum(["builtin", "turnstile"]),
  cvRetentionMonths: z.coerce.number().int().min(1).max(120),
  /** Comma-separated in the form, split and trimmed below. */
  allowedUploadExtensions: z.string().trim().max(200),
  notificationEmail: z.union([z.email(), z.literal("")]).optional(),
});

export type SavedFormsSettings = { readonly captchaProvider: "builtin" | "turnstile" };

export const saveFormsSettings = createAction<typeof formsFormSchema, SavedFormsSettings>({
  access: "settings:manage",
  schema: formsFormSchema,
  audit: ({ data }) => ({
    action: "settings.forms_updated",
    entityType: "site_setting",
    entityId: "forms",
    summary: data.captchaProvider,
  }),
  handler: async ({ input, user }): Promise<Result<SavedFormsSettings>> => {
    // No form draws the Turnstile box, so choosing it would refuse every lead.
    if (input.captchaProvider === "turnstile") {
      return fail("Turnstile is not connected to the forms yet. Keep the built-in question.");
    }
    const extensions = input.allowedUploadExtensions
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter((value) => value.length > 0);

    await writeFormsSettings(
      {
        captchaProvider: input.captchaProvider,
        cvRetentionMonths: input.cvRetentionMonths,
        allowedUploadExtensions: extensions,
        ...(input.notificationEmail ? { notificationEmail: input.notificationEmail } : {}),
      },
      user?.id ?? null,
    );
    return ok({ captchaProvider: input.captchaProvider });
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

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

export async function saveFormsSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const notificationEmail = text(form, "notificationEmail").trim();
  const result = await saveFormsSettings({
    captchaProvider: text(form, "captchaProvider") === "turnstile" ? "turnstile" : "builtin",
    cvRetentionMonths: text(form, "cvRetentionMonths"),
    allowedUploadExtensions: text(form, "allowedUploadExtensions"),
    ...(notificationEmail ? { notificationEmail } : {}),
  });
  return result.ok ? { notice: "Forms settings saved." } : stateFrom(result);
}
