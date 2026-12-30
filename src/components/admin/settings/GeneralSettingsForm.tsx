"use client";

import { useActionState } from "react";

import { saveGeneralSettingsFormAction, type FormState } from "@/actions/settings-general";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

export type GeneralSettingsValues = {
  readonly siteName: string;
  readonly legalName: string;
  readonly licenceNumber: string;
  /** Comma-separated — the field itself is plain text, not a repeater. */
  readonly associations: string;
  readonly tagline: string;
};

/**
 * The general settings form — docs/06 section 1, same shape
 * `EmailSettingsForm.tsx` uses: posting the form element itself so nothing
 * typed before hydration is lost (D-102).
 */
export function GeneralSettingsForm({ values }: { values: GeneralSettingsValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveGeneralSettingsFormAction,
    null,
  );

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-2xl flex-col gap-4">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="siteName"
          label="Site name"
          {...(state?.fieldErrors?.siteName?.[0] ? { error: state.fieldErrors.siteName[0] } : {})}
          required
        >
          {(props) => (
            <Input {...props} name="siteName" defaultValue={values.siteName} maxLength={80} />
          )}
        </Field>

        <Field
          id="legalName"
          label="Legal name"
          {...(state?.fieldErrors?.legalName?.[0] ? { error: state.fieldErrors.legalName[0] } : {})}
          required
        >
          {(props) => (
            <Input {...props} name="legalName" defaultValue={values.legalName} maxLength={120} />
          )}
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="licenceNumber"
          label="Recruiting licence number"
          help="Shown in the header, hero and footer."
          {...(state?.fieldErrors?.licenceNumber?.[0]
            ? { error: state.fieldErrors.licenceNumber[0] }
            : {})}
          required
        >
          {(props) => (
            <Input
              {...props}
              name="licenceNumber"
              defaultValue={values.licenceNumber}
              maxLength={32}
            />
          )}
        </Field>

        <Field
          id="associations"
          label="Associations / memberships"
          help="Comma-separated, up to 4 — e.g. BAIRA, IOM."
          {...(state?.fieldErrors?.associations?.[0]
            ? { error: state.fieldErrors.associations[0] }
            : {})}
        >
          {(props) => (
            <Input
              {...props}
              name="associations"
              defaultValue={values.associations}
              maxLength={200}
            />
          )}
        </Field>
      </div>

      <Field
        id="tagline"
        label="Tagline"
        {...(state?.fieldErrors?.tagline?.[0] ? { error: state.fieldErrors.tagline[0] } : {})}
      >
        {(props) => (
          <Input {...props} name="tagline" defaultValue={values.tagline} maxLength={160} />
        )}
      </Field>

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
