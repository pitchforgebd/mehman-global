"use client";

import { useActionState } from "react";

import { saveSeoSettingsFormAction, type FormState } from "@/actions/settings-seo";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

export type SeoDefaultsValues = {
  readonly titleTemplate: string;
  readonly defaultDescription: string;
  readonly ogImage: string;
  readonly twitterHandle: string;
  readonly foundingDate: string;
  /** Comma-separated — plain profile URLs, not records with their own
      fields, same "nothing fancy" shape `associations` uses. */
  readonly sameAs: string;
  readonly defaultLocale: string;
};

/**
 * The SEO Defaults form — docs/08 section B3. Saving requires `seo:manage`,
 * the same permission that opens the screen.
 */
export function SeoDefaultsForm({ values }: { values: SeoDefaultsValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveSeoSettingsFormAction,
    null,
  );

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-2xl flex-col gap-4">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <Field
        id="titleTemplate"
        label="Title template"
        help={'"%s" is replaced with the page\'s own title — e.g. "%s | Mehman Global Services".'}
        {...(state?.fieldErrors?.titleTemplate?.[0]
          ? { error: state.fieldErrors.titleTemplate[0] }
          : {})}
        required
      >
        {(props) => (
          <Input
            {...props}
            name="titleTemplate"
            defaultValue={values.titleTemplate}
            maxLength={60}
          />
        )}
      </Field>

      <Field
        id="defaultDescription"
        label="Default meta description"
        help="Used when a page or post has none of its own."
        {...(state?.fieldErrors?.defaultDescription?.[0]
          ? { error: state.fieldErrors.defaultDescription[0] }
          : {})}
        required
      >
        {(props) => (
          <Textarea
            {...props}
            name="defaultDescription"
            defaultValue={values.defaultDescription}
            maxLength={200}
            rows={3}
          />
        )}
      </Field>

      <Field
        id="ogImage"
        label="Default social share image"
        help="A path or URL to a 1200×630 image, used when a page or post has no image of its own. Leave blank for none."
        {...(state?.fieldErrors?.ogImage?.[0] ? { error: state.fieldErrors.ogImage[0] } : {})}
      >
        {(props) => (
          <Input {...props} name="ogImage" defaultValue={values.ogImage} maxLength={300} />
        )}
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="twitterHandle"
          label="Twitter / X handle"
          help="Including the @, e.g. @mehmanglobal."
          {...(state?.fieldErrors?.twitterHandle?.[0]
            ? { error: state.fieldErrors.twitterHandle[0] }
            : {})}
        >
          {(props) => (
            <Input
              {...props}
              name="twitterHandle"
              defaultValue={values.twitterHandle}
              maxLength={40}
            />
          )}
        </Field>

        <Field
          id="defaultLocale"
          label="Default locale"
          help='e.g. "en_US".'
          {...(state?.fieldErrors?.defaultLocale?.[0]
            ? { error: state.fieldErrors.defaultLocale[0] }
            : {})}
          required
        >
          {(props) => (
            <Input
              {...props}
              name="defaultLocale"
              defaultValue={values.defaultLocale}
              maxLength={10}
            />
          )}
        </Field>
      </div>

      <section
        aria-labelledby="org-heading"
        className="flex flex-col gap-4 border-t border-rule pt-6"
      >
        <h2 id="org-heading" className="text-label text-ink-3">
          Organisation schema
        </h2>

        <Field
          id="foundingDate"
          label="Founding date"
          help='ISO date, e.g. "2010-01-01". Feeds the Organization structured data.'
          {...(state?.fieldErrors?.foundingDate?.[0]
            ? { error: state.fieldErrors.foundingDate[0] }
            : {})}
        >
          {(props) => (
            <Input
              {...props}
              name="foundingDate"
              defaultValue={values.foundingDate}
              maxLength={20}
            />
          )}
        </Field>

        <Field
          id="sameAs"
          label="Profile URLs (sameAs)"
          help="Comma-separated, up to 10 — official profile pages (LinkedIn company page, Wikipedia, a directory listing, …) distinct from the social icons in the header and footer."
          {...(state?.fieldErrors?.sameAs?.[0] ? { error: state.fieldErrors.sameAs[0] } : {})}
        >
          {(props) => (
            <Textarea
              {...props}
              name="sameAs"
              defaultValue={values.sameAs}
              maxLength={2000}
              rows={3}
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
