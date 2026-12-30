"use server";

import { z } from "zod";

import { socialSchema } from "@/content/contract";
import { ok, type Result } from "@/lib/result";
import { publishContent } from "@/server/cache/publish";
import { createAction } from "@/server/actions/create-action";
import { writeSocialSettings } from "@/server/settings/social";

/**
 * The Social links settings screen's action — docs/14 Phase 9a. Same
 * "array arrives pre-parsed" shape as `settings-contact.ts`'s offices.
 */
const socialFormSchema = z.strictObject({
  // A full web address: `z.url()` alone also takes `javascript:`.
  profiles: z
    .array(
      socialSchema.refine((profile) => /^https?:\/\//i.test(profile.url), {
        path: ["url"],
        message: "Use a full address starting with https://",
      }),
    )
    .max(6),
});

export type SavedSocialSettings = { readonly profileCount: number };

export const saveSocialSettings = createAction<typeof socialFormSchema, SavedSocialSettings>({
  access: "settings:manage",
  schema: socialFormSchema,
  audit: ({ data }) => ({
    action: "settings.social_updated",
    entityType: "site_setting",
    entityId: "social",
    summary: `${data.profileCount} profile(s)`,
  }),
  handler: async ({ input, user }): Promise<Result<SavedSocialSettings>> => {
    await writeSocialSettings({ profiles: input.profiles }, user?.id ?? null);
    await publishContent(["settings"]);
    return ok({ profileCount: input.profiles.length });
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

export async function saveSocialSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const raw = form.get("profilesJson");
  let profiles: unknown;
  try {
    profiles = JSON.parse(typeof raw === "string" ? raw || "[]" : "[]");
  } catch {
    return { error: "The profile list could not be read. Reload the page and try again." };
  }

  const result = await saveSocialSettings({ profiles });
  return result.ok ? { notice: "Social links saved." } : stateFrom(result);
}
