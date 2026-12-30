"use client";

import { useActionState } from "react";

import {
  saveSmtpSettingsFormAction,
  sendTestEmailFormAction,
  type FormState,
} from "@/actions/settings-email";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

export type EmailSettingsValues = {
  readonly host: string;
  readonly port: number;
  readonly secure: boolean;
  readonly user: string;
  readonly fromName: string;
  readonly fromEmail: string;
  readonly replyTo: string;
};

/**
 * The SMTP settings form plus the "send test email" button — docs/10
 * section 4, docs/06 section 1.
 *
 * Two independent `useActionState` forms, same shape `ProfileForms.tsx`
 * uses: posting the form element itself rather than reading values in
 * JavaScript, so nothing typed before hydration is lost (D-102).
 */
export function EmailSettingsForm({
  configured,
  values,
}: {
  configured: boolean;
  values: EmailSettingsValues | null;
}) {
  const [saveState, saveAction, savePending] = useActionState<FormState, FormData>(
    saveSmtpSettingsFormAction,
    null,
  );
  const [testState, testAction, testPending] = useActionState<FormState, FormData>(
    sendTestEmailFormAction,
    null,
  );

  return (
    <div className="flex max-w-2xl flex-col gap-10">
      <form onSubmit={keepValues(saveAction)} className="flex flex-col gap-4">
        {saveState?.error ? <AuthNotice tone="error">{saveState.error}</AuthNotice> : null}
        {saveState?.notice ? <AuthNotice tone="info">{saveState.notice}</AuthNotice> : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            id="host"
            label="SMTP host"
            {...(saveState?.fieldErrors?.host?.[0] ? { error: saveState.fieldErrors.host[0] } : {})}
            required
          >
            {(props) => (
              <Input {...props} name="host" defaultValue={values?.host ?? ""} maxLength={191} />
            )}
          </Field>

          <Field
            id="port"
            label="Port"
            {...(saveState?.fieldErrors?.port?.[0] ? { error: saveState.fieldErrors.port[0] } : {})}
            required
          >
            {(props) => (
              <Input
                {...props}
                name="port"
                type="number"
                min={1}
                max={65535}
                defaultValue={values?.port ?? 587}
              />
            )}
          </Field>
        </div>

        <Checkbox
          id="secure"
          name="secure"
          defaultChecked={values?.secure ?? false}
          label="Use TLS (port 465). Leave unchecked for STARTTLS on port 587."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            id="user"
            label="Username"
            {...(saveState?.fieldErrors?.user?.[0] ? { error: saveState.fieldErrors.user[0] } : {})}
            required
          >
            {(props) => (
              <Input {...props} name="user" defaultValue={values?.user ?? ""} maxLength={191} />
            )}
          </Field>

          <Field
            id="password"
            label="Password"
            {...(configured ? { help: "Leave blank to keep the current password." } : {})}
            {...(saveState?.fieldErrors?.password?.[0]
              ? { error: saveState.fieldErrors.password[0] }
              : {})}
            required={!configured}
          >
            {(props) => (
              <Input
                {...props}
                name="password"
                type="password"
                autoComplete="new-password"
                maxLength={500}
              />
            )}
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            id="fromName"
            label="From name"
            {...(saveState?.fieldErrors?.fromName?.[0]
              ? { error: saveState.fieldErrors.fromName[0] }
              : {})}
            required
          >
            {(props) => (
              <Input
                {...props}
                name="fromName"
                defaultValue={values?.fromName ?? "Mehman Global Services"}
                maxLength={191}
              />
            )}
          </Field>

          <Field
            id="fromEmail"
            label="From email"
            {...(saveState?.fieldErrors?.fromEmail?.[0]
              ? { error: saveState.fieldErrors.fromEmail[0] }
              : {})}
            required
          >
            {(props) => (
              <Input
                {...props}
                name="fromEmail"
                type="email"
                defaultValue={values?.fromEmail ?? ""}
              />
            )}
          </Field>
        </div>

        <Field
          id="replyTo"
          label="Reply-to (optional)"
          help="Leave blank to use the from email."
          {...(saveState?.fieldErrors?.replyTo?.[0]
            ? { error: saveState.fieldErrors.replyTo[0] }
            : {})}
        >
          {(props) => (
            <Input {...props} name="replyTo" type="email" defaultValue={values?.replyTo ?? ""} />
          )}
        </Field>

        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={savePending}
          className="self-start"
        >
          {savePending ? "Saving…" : "Save settings"}
        </Button>
      </form>

      <section
        aria-labelledby="test-email"
        className="flex flex-col gap-3 border-t border-rule pt-6"
      >
        <h2 id="test-email" className="text-label text-ink-3">
          Send a test email
        </h2>
        <p className="measure text-sm text-ink-2">
          Sends a short message to your own signed-in email address using the settings saved above.
        </p>

        <form onSubmit={keepValues(testAction)}>
          {testState?.error ? <AuthNotice tone="error">{testState.error}</AuthNotice> : null}
          {testState?.notice ? <AuthNotice tone="info">{testState.notice}</AuthNotice> : null}

          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={testPending}
            className="mt-3 self-start"
          >
            {testPending ? "Sending…" : "Send test email"}
          </Button>
        </form>
      </section>
    </div>
  );
}
