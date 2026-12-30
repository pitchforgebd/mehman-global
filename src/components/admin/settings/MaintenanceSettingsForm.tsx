"use client";

import { useActionState } from "react";

import { saveMaintenanceSettingsFormAction, type FormState } from "@/actions/settings-maintenance";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Textarea } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

export type MaintenanceSettingsValues = {
  readonly enabled: boolean;
  readonly message: string;
};

/**
 * The maintenance mode form — docs/06 section 1.
 *
 * Saving this requires `system:maintenance`, not the generic
 * `settings:manage` — a signed-in Admin without that permission can open
 * this screen but gets the action's own "you do not have permission"
 * failure on submit, same as any other action-level check.
 */
export function MaintenanceSettingsForm({ values }: { values: MaintenanceSettingsValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveMaintenanceSettingsFormAction,
    null,
  );

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-2xl flex-col gap-4">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <Checkbox
        id="enabled"
        name="enabled"
        defaultChecked={values.enabled}
        label="Take the public site offline. A signed-in admin still sees the real site; everyone
          else sees the message below."
      />

      <Field
        id="message"
        label="Message shown to visitors"
        {...(state?.fieldErrors?.message?.[0] ? { error: state.fieldErrors.message[0] } : {})}
      >
        {(props) => (
          <Textarea
            {...props}
            name="message"
            defaultValue={values.message}
            maxLength={500}
            rows={4}
            placeholder="We're making some improvements and will be back shortly."
          />
        )}
      </Field>

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
