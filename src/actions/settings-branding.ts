"use server";

import { z } from "zod";

import { fail, ok, type Result } from "@/lib/result";
import { meetsContrast } from "@/lib/contrast";
import { createAction } from "@/server/actions/create-action";
import { publishContent } from "@/server/cache/publish";
import { saveBrandingSettings } from "@/server/settings/branding";

/**
 * The branding settings screen's action — docs/09 section 9.
 *
 * `logoMediaId`/`faviconMediaId`/`appIconMediaId` each come from
 * `MediaPicker`, which has no native form participation of its own — the
 * form carries a hidden input mirroring its React state
 * (`BrandingSettingsForm.tsx`), so the value still posts before hydration.
 *
 * **Colours are rejected, never clamped**, against the page background —
 * docs/09 section 9's "brand colour inputs in settings are rejected if they
 * fail against paper/ink." Checked against `--color-paper` specifically: a
 * brand colour's own use on the public site is as text/icon colour on light
 * surfaces (`text-brand`, the logo mark), not as a background behind white
 * text, which is the pairing "against ink" would actually mean.
 */
const HEX = /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/;
const PAPER = "#fcfcfb";

const optionalMediaId = z.union([z.string().trim().min(1), z.literal("")]).optional();
const optionalColor = z
  .union([z.string().trim().regex(HEX, "Enter a hex colour, e.g. #1f6f4a"), z.literal("")])
  .optional();

const brandingFormSchema = z.strictObject({
  logoMediaId: optionalMediaId,
  faviconMediaId: optionalMediaId,
  appIconMediaId: optionalMediaId,
  // A percentage of the logo's own built-in size — `coerce` because form
  // fields arrive as strings; `catch(100)` so a cleared or otherwise empty
  // field falls back to today's size rather than failing the whole save.
  logoScale: z.coerce.number().int().min(50).max(200).catch(100),
  primaryColor: optionalColor,
  accentColor: optionalColor,
});

export type SavedBrandingSettings = { readonly saved: true };

export const saveBrandingSettingsAction = createAction<
  typeof brandingFormSchema,
  SavedBrandingSettings
>({
  access: "settings:manage",
  schema: brandingFormSchema,
  audit: () => ({
    action: "settings.branding_updated",
    entityType: "site_setting",
    entityId: "branding",
  }),
  handler: async ({ input, user }): Promise<Result<SavedBrandingSettings>> => {
    if (input.primaryColor && !meetsContrast(input.primaryColor, PAPER, { size: "normal" })) {
      return fail("Primary colour does not have enough contrast against the page background.", {
        primaryColor: [`Needs at least 4.5:1 contrast against ${PAPER}.`],
      });
    }
    if (input.accentColor && !meetsContrast(input.accentColor, PAPER, { size: "normal" })) {
      return fail("Accent colour does not have enough contrast against the page background.", {
        accentColor: [`Needs at least 4.5:1 contrast against ${PAPER}.`],
      });
    }

    await saveBrandingSettings(
      {
        ...(input.logoMediaId ? { logoMediaId: input.logoMediaId } : {}),
        ...(input.faviconMediaId ? { faviconMediaId: input.faviconMediaId } : {}),
        ...(input.appIconMediaId ? { appIconMediaId: input.appIconMediaId } : {}),
        logoScale: input.logoScale,
        ...(input.primaryColor ? { primaryColor: input.primaryColor } : {}),
        ...(input.accentColor ? { accentColor: input.accentColor } : {}),
      },
      user?.id ?? null,
    );
    // Logo, favicon, app icon and brand colours are all public.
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

export async function saveBrandingSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await saveBrandingSettingsAction({
    logoMediaId: text(form, "logoMediaId"),
    faviconMediaId: text(form, "faviconMediaId"),
    appIconMediaId: text(form, "appIconMediaId"),
    logoScale: text(form, "logoScale"),
    primaryColor: text(form, "primaryColor"),
    accentColor: text(form, "accentColor"),
  });
  return result.ok ? { notice: "Branding saved." } : stateFrom(result);
}
