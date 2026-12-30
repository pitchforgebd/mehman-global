"use client";

import { useActionState } from "react";

import { savePopupsSettingsFormAction, type FormState } from "@/actions/settings-popups";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

export type PopupsSettingsValues = {
  readonly jobOrderTitle: string;
  readonly jobOrderDescription: string;
  readonly cvTitle: string;
  readonly cvDescription: string;
};

/** The popups settings form — docs/06 section 1. Four plain text fields. */
export function PopupsSettingsForm({ values }: { values: PopupsSettingsValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    savePopupsSettingsFormAction,
    null,
  );

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-2xl flex-col gap-8">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <section className="flex flex-col gap-4">
        <h2 className="text-label text-ink-3">Submit a job demand</h2>

        <Field
          id="jobOrderTitle"
          label="Title"
          {...(state?.fieldErrors?.jobOrderTitle?.[0]
            ? { error: state.fieldErrors.jobOrderTitle[0] }
            : {})}
          required
        >
          {(props) => (
            <Input
              {...props}
              name="jobOrderTitle"
              defaultValue={values.jobOrderTitle}
              maxLength={120}
            />
          )}
        </Field>

        <Field
          id="jobOrderDescription"
          label="Description"
          {...(state?.fieldErrors?.jobOrderDescription?.[0]
            ? { error: state.fieldErrors.jobOrderDescription[0] }
            : {})}
          required
        >
          {(props) => (
            <Textarea
              {...props}
              name="jobOrderDescription"
              defaultValue={values.jobOrderDescription}
              maxLength={300}
              rows={3}
            />
          )}
        </Field>
      </section>

      <section className="flex flex-col gap-4 border-t border-rule pt-6">
        <h2 className="text-label text-ink-3">Submit your CV</h2>

        <Field
          id="cvTitle"
          label="Title"
          {...(state?.fieldErrors?.cvTitle?.[0] ? { error: state.fieldErrors.cvTitle[0] } : {})}
          required
        >
          {(props) => (
            <Input {...props} name="cvTitle" defaultValue={values.cvTitle} maxLength={120} />
          )}
        </Field>

        <Field
          id="cvDescription"
          label="Description"
          {...(state?.fieldErrors?.cvDescription?.[0]
            ? { error: state.fieldErrors.cvDescription[0] }
            : {})}
          required
        >
          {(props) => (
            <Textarea
              {...props}
              name="cvDescription"
              defaultValue={values.cvDescription}
              maxLength={300}
              rows={3}
            />
          )}
        </Field>
      </section>

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save popup text"}
      </Button>
    </form>
  );
}
