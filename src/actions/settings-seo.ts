"use server";

import { z } from "zod";

import { ok, type Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { publishContent } from "@/server/cache/publish";
import { saveSeoSettings } from "@/server/settings/seo";

/**
 * The SEO Defaults screen's action — docs/08 section B3, docs/14 Phase 9b-2
 * Stage 2. Gated on `seo:manage` alone, same single-tier shape as every
 * other `/admin/seo/*` screen (`settings-crawl.ts`'s own comment) rather
 * than the Phase 9a settings groups' `settings:view`+finer-permission
 * split.
 *
 * `sameAs` arrives as one comma-separated field and is split into the array
 * `settingsSchema.seo.sameAs` expects — the same "nothing fancy" shape
 * `settings-general.ts` already uses for `associations`, not a repeatable
 * row-by-row editor: these are plain profile URLs, not records with their
 * own fields (contrast `settings-social.ts`'s `profiles`, each a `{
 * network, url }` pair the UI needs a network picker for).
 */
const optionalText = (max: number) =>
  z.union([z.string().trim().min(1).max(max), z.literal("")]).optional();

const seoFormSchema = z.strictObject({
  titleTemplate: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .refine(
      (v) => v.includes("%s"),
      'Must include "%s" — that is what Next replaces with the page title.',
    ),
  defaultDescription: z.string().trim().min(1).max(200),
  ogImage: optionalText(300),
  twitterHandle: optionalText(40),
  foundingDate: optionalText(20),
  sameAs: z
    .string()
    .trim()
    .max(2000)
    .transform((value) =>
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().max(300)).max(10)),
  defaultLocale: z.string().trim().min(2).max(10),
});

export type SavedSeoSettings = { readonly titleTemplate: string };

export const saveSeoSettingsAction = createAction<typeof seoFormSchema, SavedSeoSettings>({
  access: "seo:manage",
  schema: seoFormSchema,
  audit: ({ data }) => ({
    action: "settings.seo_updated",
    entityType: "site_setting",
    entityId: "seo",
    summary: data.titleTemplate,
  }),
  handler: async ({ input, user }): Promise<Result<SavedSeoSettings>> => {
    await saveSeoSettings(
      {
        titleTemplate: input.titleTemplate,
        defaultDescription: input.defaultDescription,
        ...(input.ogImage ? { ogImage: input.ogImage } : {}),
        ...(input.twitterHandle ? { twitterHandle: input.twitterHandle } : {}),
        ...(input.foundingDate ? { foundingDate: input.foundingDate } : {}),
        sameAs: input.sameAs,
        defaultLocale: input.defaultLocale,
      },
      user?.id ?? null,
    );
    await publishContent(["settings"]);
    return ok({ titleTemplate: input.titleTemplate });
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

export async function saveSeoSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await saveSeoSettingsAction({
    titleTemplate: text(form, "titleTemplate"),
    defaultDescription: text(form, "defaultDescription"),
    ogImage: text(form, "ogImage"),
    twitterHandle: text(form, "twitterHandle"),
    foundingDate: text(form, "foundingDate"),
    sameAs: text(form, "sameAs"),
    defaultLocale: text(form, "defaultLocale"),
  });
  return result.ok ? { notice: "SEO defaults saved." } : stateFrom(result);
}
