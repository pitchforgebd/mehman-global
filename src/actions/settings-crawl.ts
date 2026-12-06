"use server";

import { z } from "zod";

import { ok, type Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { publishContent } from "@/server/cache/publish";
import { setPageIncludeInSitemap } from "@/server/services/pages";
import { saveCrawlSettings } from "@/server/settings/crawl";

/**
 * The robots/sitemap settings screen's actions — docs/14 Phase 9b-1, docs/08
 * section B6.
 *
 * Gated on `seo:manage` alone, both to open the screen and to save it — the
 * single-tier permission `src/server/auth/permissions.ts` already seeds
 * (the "SEO Manager" role), unlike the `settings:view`+finer-permission
 * split every Phase 9a settings screen uses.
 */

/** Each non-empty, non-comment line must look like a real robots.txt
    directive — garbage here breaks every crawler's parse of the file, and
    that is worse than refusing to save it. */
const ROBOTS_DIRECTIVE = /^(user-agent|allow|disallow|sitemap|crawl-delay)\s*:/i;

function robotsRulesAreWellFormed(text: string): boolean {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"))
    .every((line) => ROBOTS_DIRECTIVE.test(line));
}

const crawlFormSchema = z.strictObject({
  robotsExtraRules: z
    .string()
    .trim()
    .max(2000)
    .refine(
      robotsRulesAreWellFormed,
      "Each line must start with User-agent:, Allow:, Disallow:, Sitemap: or Crawl-delay: (or # for a comment).",
    ),
  discourageIndexing: z.boolean(),
  llmsTxtEnabled: z.boolean(),
  llmsTxtIntro: z.string().trim().max(500),
});

export type SavedCrawlSettings = { readonly discourageIndexing: boolean };

export const saveCrawlSettingsAction = createAction<typeof crawlFormSchema, SavedCrawlSettings>({
  access: "seo:manage",
  schema: crawlFormSchema,
  audit: ({ data }) => ({
    action: "settings.crawl_updated",
    entityType: "site_setting",
    entityId: "crawl",
    summary: data.discourageIndexing ? "discourage indexing on" : "discourage indexing off",
  }),
  handler: async ({ input, user }): Promise<Result<SavedCrawlSettings>> => {
    await saveCrawlSettings(input, user?.id ?? null);
    await publishContent(["settings"]);
    return ok({ discourageIndexing: input.discourageIndexing });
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

export async function saveCrawlSettingsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await saveCrawlSettingsAction({
    robotsExtraRules: text(form, "robotsExtraRules"),
    discourageIndexing: form.get("discourageIndexing") === "on",
    llmsTxtEnabled: form.get("llmsTxtEnabled") === "on",
    llmsTxtIntro: text(form, "llmsTxtIntro"),
  });
  return result.ok ? { notice: "Crawl settings saved." } : stateFrom(result);
}

/* ── the sitemap preview's exclude toggle ────────────────────────────── */

const toggleSitemapFormSchema = z.strictObject({
  pageId: z.string().min(1),
  includeInSitemap: z.boolean(),
});

export type ToggledSitemapPage = {
  readonly pageId: string;
  readonly includeInSitemap: boolean;
};

/** Not `updatePageSettings` — see `setPageIncludeInSitemap`'s own comment. */
export const toggleSitemapInclusionAction = createAction<
  typeof toggleSitemapFormSchema,
  ToggledSitemapPage
>({
  access: "seo:manage",
  schema: toggleSitemapFormSchema,
  audit: ({ data }) => ({
    action: "settings.sitemap_inclusion_toggled",
    entityType: "page",
    entityId: data.pageId,
    summary: data.includeInSitemap ? "included" : "excluded",
  }),
  handler: async ({ input }): Promise<Result<ToggledSitemapPage>> => {
    const result = await setPageIncludeInSitemap(input.pageId, input.includeInSitemap);
    if (!result.ok) return result;
    return ok({ pageId: result.data.id, includeInSitemap: result.data.includeInSitemap });
  },
});
