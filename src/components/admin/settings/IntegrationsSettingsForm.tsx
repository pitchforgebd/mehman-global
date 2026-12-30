"use client";

import { useActionState } from "react";

import {
  saveIntegrationsSettingsFormAction,
  type FormState,
} from "@/actions/settings-integrations";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

export type IntegrationsValues = {
  readonly ga4Id: string;
  readonly gtmId: string;
  readonly metaPixelId: string;
  readonly searchConsoleVerification: string;
  readonly turnstileSiteKey: string;
  readonly bingVerification: string;
  readonly indexNowKey: string;
};

export function IntegrationsSettingsForm({
  configured,
  values,
}: {
  configured: boolean;
  values: IntegrationsValues;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveIntegrationsSettingsFormAction,
    null,
  );

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-2xl flex-col gap-4">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="ga4Id" label="Google Analytics 4 ID" help="e.g. G-XXXXXXXXXX">
          {(props) => <Input {...props} name="ga4Id" defaultValue={values.ga4Id} maxLength={40} />}
        </Field>
        <Field id="gtmId" label="Google Tag Manager ID" help="e.g. GTM-XXXXXXX">
          {(props) => <Input {...props} name="gtmId" defaultValue={values.gtmId} maxLength={40} />}
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="metaPixelId" label="Meta Pixel ID">
          {(props) => (
            <Input {...props} name="metaPixelId" defaultValue={values.metaPixelId} maxLength={40} />
          )}
        </Field>
        <Field id="searchConsoleVerification" label="Search Console verification code">
          {(props) => (
            <Input
              {...props}
              name="searchConsoleVerification"
              defaultValue={values.searchConsoleVerification}
              maxLength={200}
            />
          )}
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="bingVerification" label="Bing verification code">
          {(props) => (
            <Input
              {...props}
              name="bingVerification"
              defaultValue={values.bingVerification}
              maxLength={200}
            />
          )}
        </Field>
        <Field
          id="indexNowKey"
          label="IndexNow key"
          help="Generate one at indexnow.org — verified automatically via /api/seo/indexnow-key, no file upload needed."
        >
          {(props) => (
            <Input
              {...props}
              name="indexNowKey"
              defaultValue={values.indexNowKey}
              maxLength={200}
            />
          )}
        </Field>
      </div>

      <section
        aria-labelledby="turnstile-heading"
        className="flex flex-col gap-4 border-t border-rule pt-6"
      >
        <h2 id="turnstile-heading" className="text-label text-ink-3">
          Cloudflare Turnstile
        </h2>

        <Field id="turnstileSiteKey" label="Site key">
          {(props) => (
            <Input
              {...props}
              name="turnstileSiteKey"
              defaultValue={values.turnstileSiteKey}
              maxLength={200}
            />
          )}
        </Field>

        <Field
          id="turnstileSecret"
          label="Secret key"
          help={
            configured ? "Leave blank to keep the current secret." : "Required to enable Turnstile."
          }
        >
          {(props) => (
            <Input
              {...props}
              name="turnstileSecret"
              type="password"
              autoComplete="new-password"
              maxLength={500}
            />
          )}
        </Field>
      </section>

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
