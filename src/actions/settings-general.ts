"use server";

import { z } from "zod";

import { ok, type Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { publishContent } from "@/server/cache/publish";
import { saveGeneralSettings } from "@/server/settings/general";

/**
 * The general settings screen's action — docs/06 section 1
 * (`/admin/settings/general`).
 *
 * `associations` arrives as one comma-separated field (plain text, "nothing
 * fancy" per the Phase 9a brief) and is split into the array
 * `settingsSchema.associations` expects.
 */
const generalFormSchema = z.strictObject({
  siteName: z.string().trim().min(1).max(80),
  legalName: z.string().trim().min(1).max(120),
  licenceNumber: z.string().trim().min(1).max(32),
  associations: z
    .string()
    .trim()
    .max(200)
    .transform((value) =>
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().max(40)).max(4)),
  tagline: z.string().trim().max(160),
});

export type SavedGeneralSettings = { readonly siteName: string };

export const saveGeneralSettingsAction = createAction<
  typeof generalFormSchema,
  SavedGeneralSettings
>({
  access: "settings:manage",
  schema: generalFormSchema,
  audit: ({ data }) => ({
    action: "settings.general_updated",
    entityType: "site_setting",
    entityId: "general",
    summary: data.siteName,
  }),
  handler: async ({ input, user }): Promise<Result<SavedGeneralSettings>> => {
    await saveGeneralSettings(input, user?.id ?? null);
    // General feeds the public `PublicSettings` object directly.
    await publishContent(["settings"]);
    return ok({ siteName: input.siteName });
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

export async function saveGeneralSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await saveGeneralSettingsAction({
    siteName: text(form, "siteName"),
    legalName: text(form, "legalName"),
    licenceNumber: text(form, "licenceNumber"),
    associations: text(form, "associations"),
    tagline: text(form, "tagline"),
  });
  return result.ok ? { notice: "General settings saved." } : stateFrom(result);
}
