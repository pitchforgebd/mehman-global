"use client";

import { useActionState, useState } from "react";

import { inviteFormAction, type FormState } from "@/actions/users";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

/**
 * Invite somebody — docs/06 section 3.
 *
 * A dialog rather than a page at `/admin/users/new`, because there is no
 * account to edit yet: an invitation is three fields and a link in an email,
 * and a route for it would be a URL that means nothing to come back to.
 *
 * The roles offered are the ones the server already decided this person may
 * hand out (`assignableRolesFor`). A select listing every role and an action
 * that refuses afterwards is a form that offers a choice it knows will fail —
 * and the action checks again regardless, because a select is markup and
 * markup is editable.
 *
 * The form posts the form element with `useActionState`, like the password
 * forms: a handler that reads the inputs in JavaScript loses whatever was
 * typed before hydration, which on a slow phone is everything.
 */
export type AssignableRole = {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
};

export function InviteUserForm({ roles }: { roles: readonly AssignableRole[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(inviteFormAction, null);
  // The result last closed, so opening again starts a new form.
  const [dismissed, setDismissed] = useState<FormState>(null);
  function close() {
    setOpen(false);
    setDismissed(state);
  }

  // Nothing to offer: a Super Admin sees every role here, and anybody who can
  // assign none should be told why rather than shown an empty select.
  if (roles.length === 0) {
    return (
      <p className="text-sm text-ink-3">
        You cannot invite anybody, because every role includes permissions you do not have.
      </p>
    );
  }

  return (
    <>
      <Button type="button" icon="plus" iconPosition="start" onClick={() => setOpen(true)}>
        Invite someone
      </Button>

      <Dialog
        open={open}
        onClose={close}
        title="Invite someone"
        description="They choose their own password from the link. It is good for 72 hours."
        size="sm"
      >
        {state?.notice && state !== dismissed ? (
          <div className="flex flex-col gap-4">
            <p
              role="alert"
              className="rounded-sm border-l-2 border-brand bg-paper-2 px-4 py-3 text-sm text-ink-2"
            >
              {state.notice}
            </p>
            <Button type="button" variant="secondary" onClick={close}>
              Close
            </Button>
          </div>
        ) : (
          <form onSubmit={keepValues(action)} className="flex flex-col gap-6">
            {state?.error ? (
              <p
                role="alert"
                className="rounded-sm border-l-2 border-danger bg-paper-2 px-4 py-3 text-sm text-ink"
              >
                {state.error}
              </p>
            ) : null}

            <Field
              id="invite-name"
              label="Their name"
              help="As it will appear on anything they publish."
              {...fieldError(state, "name")}
              required
            >
              {(props) => <Input {...props} name="name" autoComplete="off" />}
            </Field>

            <Field
              id="invite-email"
              label="Their email"
              help="The invitation goes here, and it becomes their sign-in."
              {...fieldError(state, "email")}
              required
            >
              {(props) => (
                <Input
                  {...props}
                  name="email"
                  type="email"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              )}
            </Field>

            <Field id="invite-role" label="Role" {...fieldError(state, "roleId")} required>
              {(props) => (
                <Select {...props} name="roleId" defaultValue={roles[0]?.id ?? ""}>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={pending}>
                {pending ? "Sending…" : "Send the invitation"}
              </Button>
              <Button type="button" variant="ghost" onClick={close}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}

/** The same two lines as the password forms: a field error, or no prop at all. */
function fieldError(state: FormState, field: string): { error: string } | Record<string, never> {
  const message = state?.fieldErrors?.[field]?.[0];
  return message ? { error: message } : {};
}
