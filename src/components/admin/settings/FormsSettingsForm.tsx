"use client";

import { useActionState } from "react";

import { saveFormsSettingsFormAction, type FormState } from "@/actions/settings-forms";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import type { FormsSettings } from "@/server/settings/forms";
import { keepValues } from "@/lib/keep-values";

export function FormsSettingsForm({ values }: { values: FormsSettings }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveFormsSettingsFormAction,
    null,
  );

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-2xl flex-col gap-4">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <Field
        id="captchaProvider"
        label="Captcha provider"
        help="Cloudflare Turnstile is not connected to the forms yet, so it cannot be chosen: every message would be refused."
      >
        {(props) => (
          <Select
            {...props}
            name="captchaProvider"
            defaultValue={values.captchaProvider}
            className="max-w-xs"
          >
            <option value="builtin">Built-in math question</option>
            <option value="turnstile" disabled>
              Cloudflare Turnstile (not available yet)
            </option>
          </Select>
        )}
      </Field>

      <Field
        id="cvRetentionMonths"
        label="CV retention (months)"
        help="Candidate records older than this are anonymised by the nightly retention job."
        required
        {...(state?.fieldErrors?.cvRetentionMonths?.[0]
          ? { error: state.fieldErrors.cvRetentionMonths[0] }
          : {})}
      >
        {(props) => (
          <Input
            {...props}
            name="cvRetentionMonths"
            type="number"
            min={1}
            max={120}
            defaultValue={values.cvRetentionMonths}
            className="max-w-xs"
          />
        )}
      </Field>

      <Field
        id="allowedUploadExtensions"
        label="Allowed upload extensions"
        help="Comma-separated, informational — the real limits are enforced in code."
      >
        {(props) => (
          <Input
            {...props}
            name="allowedUploadExtensions"
            defaultValue={values.allowedUploadExtensions.join(", ")}
          />
        )}
      </Field>

      <Field
        id="notificationEmail"
        label="Admin notification email (optional)"
        help="Leave blank to use the SMTP settings' from address for every form."
        {...(state?.fieldErrors?.notificationEmail?.[0]
          ? { error: state.fieldErrors.notificationEmail[0] }
          : {})}
      >
        {(props) => (
          <Input
            {...props}
            name="notificationEmail"
            type="email"
            defaultValue={values.notificationEmail ?? ""}
          />
        )}
      </Field>

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
