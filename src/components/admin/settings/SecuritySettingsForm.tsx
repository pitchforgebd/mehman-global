"use client";

import { useActionState } from "react";

import { saveSecuritySettingsFormAction, type FormState } from "@/actions/settings-security";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

export function SecuritySettingsForm({
  roles,
  requiredRoles,
}: {
  roles: Array<{ name: string; isSystem: boolean }>;
  requiredRoles: string[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveSecuritySettingsFormAction,
    null,
  );

  return (
    <form onSubmit={keepValues(action)} className="flex max-w-xl flex-col gap-4">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium text-ink">Require a second factor for</legend>
        {roles.map((role) => (
          <Checkbox
            key={role.name}
            id={`role-${role.name}`}
            name="twoFactorRequiredRoles"
            value={role.name}
            defaultChecked={requiredRoles.includes(role.name)}
            label={role.name}
          />
        ))}
      </fieldset>

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
