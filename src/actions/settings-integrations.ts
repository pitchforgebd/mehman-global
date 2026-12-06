"use server";

import { z } from "zod";

import { ok, type Result } from "@/lib/result";
import { publishContent } from "@/server/cache/publish";
import { createAction } from "@/server/actions/create-action";
import {
  readIntegrationsSettings,
  writeIntegrationsSettings,
} from "@/server/settings/integrations";

/**
 * The Integrations settings screen's action — docs/14 Phase 9a, Risk R8.
 *
 * `publishContent(["settings"])` runs here even though this group also
 * holds a secret: the five IDs it writes are part of `PublicSettings`
 * (`src/content/sources/database.ts` picks only those out of the row before
 * parsing), so a change to any of them does need to go live — the secret
 * never reaches that pick in the first place.
 */
const emptyOr = (schema: z.ZodString) => z.union([schema, z.literal("")]).optional();

const integrationsFormSchema = z.strictObject({
  ga4Id: emptyOr(z.string().trim().max(40)),
  gtmId: emptyOr(z.string().trim().max(40)),
  metaPixelId: emptyOr(z.string().trim().max(40)),
  searchConsoleVerification: emptyOr(z.string().trim().max(200)),
  turnstileSiteKey: emptyOr(z.string().trim().max(200)),
  /** Public, not secret — docs/14 Phase 9b-1, see `integrationsPublicSchema`'s
      own comment in `src/content/contract.ts`. No "blank keeps the stored
      value" handling, unlike the Turnstile secret below. */
  bingVerification: emptyOr(z.string().trim().max(200)),
  indexNowKey: emptyOr(z.string().trim().max(200)),
  /** Blank means "keep the secret already stored" — see the handler. */
  turnstileSecret: z.string().trim().max(500),
});

export type SavedIntegrationsSettings = { readonly configured: boolean };

export const saveIntegrationsSettings = createAction<
  typeof integrationsFormSchema,
  SavedIntegrationsSettings
>({
  access: "settings.integrations:manage",
  schema: integrationsFormSchema,
  audit: () => ({
    action: "settings.integrations_updated",
    entityType: "site_setting",
    entityId: "integrations",
  }),
  handler: async ({ input, user }): Promise<Result<SavedIntegrationsSettings>> => {
    const existing = await readIntegrationsSettings();
    const turnstileSecret =
      input.turnstileSecret.length > 0 ? input.turnstileSecret : existing.turnstileSecret;

    await writeIntegrationsSettings(
      {
        ...(input.ga4Id ? { ga4Id: input.ga4Id } : {}),
        ...(input.gtmId ? { gtmId: input.gtmId } : {}),
        ...(input.metaPixelId ? { metaPixelId: input.metaPixelId } : {}),
        ...(input.searchConsoleVerification
          ? { searchConsoleVerification: input.searchConsoleVerification }
          : {}),
        ...(input.turnstileSiteKey ? { turnstileSiteKey: input.turnstileSiteKey } : {}),
        ...(input.bingVerification ? { bingVerification: input.bingVerification } : {}),
        ...(input.indexNowKey ? { indexNowKey: input.indexNowKey } : {}),
        ...(turnstileSecret ? { turnstileSecret } : {}),
      },
      user?.id ?? null,
    );
    await publishContent(["settings"]);
    return ok({ configured: Boolean(turnstileSecret) });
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

export async function saveIntegrationsSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await saveIntegrationsSettings({
    ga4Id: text(form, "ga4Id"),
    gtmId: text(form, "gtmId"),
    metaPixelId: text(form, "metaPixelId"),
    searchConsoleVerification: text(form, "searchConsoleVerification"),
    turnstileSiteKey: text(form, "turnstileSiteKey"),
    bingVerification: text(form, "bingVerification"),
    indexNowKey: text(form, "indexNowKey"),
    turnstileSecret: text(form, "turnstileSecret"),
  });
  return result.ok ? { notice: "Integration settings saved." } : stateFrom(result);
}
