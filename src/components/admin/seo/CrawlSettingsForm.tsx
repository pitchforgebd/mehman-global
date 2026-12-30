"use client";

import { useActionState } from "react";

import { saveCrawlSettingsFormAction, type FormState } from "@/actions/settings-crawl";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Textarea } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

export type CrawlSettingsValues = {
  readonly robotsExtraRules: string;
  readonly discourageIndexing: boolean;
  readonly llmsTxtEnabled: boolean;
  readonly llmsTxtIntro: string;
};

/**
 * The robots/sitemap settings screen's crawl-control form — docs/08 section
 * B6. Saving this requires `seo:manage`, the same permission that opens the
 * screen (no finer-grained split, unlike the Phase 9a settings groups).
 */
export function CrawlSettingsForm({ values }: { values: CrawlSettingsValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveCrawlSettingsFormAction,
    null,
  );

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-2xl flex-col gap-4">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <Checkbox
        id="discourageIndexing"
        name="discourageIndexing"
        defaultChecked={values.discourageIndexing}
        label="Discourage search engines from indexing this site. Forces Disallow: / in
          robots.txt and noindex on every page — meant for a staging copy, not the live
          site."
      />

      <Field
        id="robotsExtraRules"
        label="Extra robots.txt rules"
        help="Appended after the default rules. One directive per line — User-agent:,
          Allow:, Disallow:, Sitemap: or Crawl-delay: (# for a comment)."
        {...(state?.fieldErrors?.robotsExtraRules?.[0]
          ? { error: state.fieldErrors.robotsExtraRules[0] }
          : {})}
      >
        {(props) => (
          <Textarea
            {...props}
            name="robotsExtraRules"
            defaultValue={values.robotsExtraRules}
            maxLength={2000}
            rows={4}
            placeholder={"User-agent: GPTBot\nDisallow: /"}
          />
        )}
      </Field>

      <section
        aria-labelledby="llms-heading"
        className="flex flex-col gap-4 border-t border-rule pt-6"
      >
        <h2 id="llms-heading" className="text-label text-ink-3">
          llms.txt
        </h2>

        <Checkbox
          id="llmsTxtEnabled"
          name="llmsTxtEnabled"
          defaultChecked={values.llmsTxtEnabled}
          label="Publish /llms.txt — a plain-text summary for AI crawlers, listing the
            services pages."
        />

        <Field
          id="llmsTxtIntro"
          label="Intro text"
          {...(state?.fieldErrors?.llmsTxtIntro?.[0]
            ? { error: state.fieldErrors.llmsTxtIntro[0] }
            : {})}
        >
          {(props) => (
            <Textarea
              {...props}
              name="llmsTxtIntro"
              defaultValue={values.llmsTxtIntro}
              maxLength={500}
              rows={3}
              placeholder="A short description of what the company does and who it serves."
            />
          )}
        </Field>
      </section>

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
