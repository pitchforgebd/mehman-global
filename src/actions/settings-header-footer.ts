"use server";

import { z } from "zod";

import { ok, type Result } from "@/lib/result";
import { linkValueSchema } from "@/sections/link";
import { createAction } from "@/server/actions/create-action";
import { publishContent } from "@/server/cache/publish";
import { saveHeaderFooterSettings } from "@/server/settings/header-footer";

/**
 * The header & footer settings screen's action — docs/06 section 1
 * (`/admin/settings/header-footer`).
 *
 * `primary`/`secondary` come from `LinkValuePicker`, a controlled component
 * with no native form participation of its own. The form posts each as one
 * JSON-stringified hidden input (`HeaderFooterSettingsForm.tsx`); parsed
 * back here with `.transform(JSON.parse).pipe(linkValueSchema)` so a
 * malformed value fails validation rather than throwing.
 */
const ctaField = z
  .string()
  .min(1)
  .transform((value, ctx) => {
    try {
      return JSON.parse(value) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "Not a valid link" });
      return z.NEVER;
    }
  })
  .pipe(linkValueSchema);

const mediaIdField = z.union([z.string().trim().min(1), z.literal("")]).optional();

const headerFooterFormSchema = z.strictObject({
  primary: ctaField,
  secondary: ctaField,
  ctaTitle: z.string().trim().min(1).max(160),
  ctaDescription: z.string().trim().min(1).max(300),
  companyProfileMediaId: mediaIdField,
});

export type SavedHeaderFooterSettings = { readonly saved: true };

export const saveHeaderFooterSettingsAction = createAction<
  typeof headerFooterFormSchema,
  SavedHeaderFooterSettings
>({
  access: "settings:manage",
  schema: headerFooterFormSchema,
  audit: () => ({
    action: "settings.header_footer_updated",
    entityType: "site_setting",
    entityId: "header-footer",
  }),
  handler: async ({ input, user }): Promise<Result<SavedHeaderFooterSettings>> => {
    await saveHeaderFooterSettings(
      {
        headerCtas: { primary: input.primary, secondary: input.secondary },
        footer: {
          ctaTitle: input.ctaTitle,
          ctaDescription: input.ctaDescription,
          ...(input.companyProfileMediaId
            ? { companyProfileMediaId: input.companyProfileMediaId }
            : {}),
        },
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

export async function saveHeaderFooterSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await saveHeaderFooterSettingsAction({
    primary: text(form, "primary"),
    secondary: text(form, "secondary"),
    ctaTitle: text(form, "ctaTitle"),
    ctaDescription: text(form, "ctaDescription"),
    companyProfileMediaId: text(form, "companyProfileMediaId"),
  });
  return result.ok ? { notice: "Header & footer settings saved." } : stateFrom(result);
}
