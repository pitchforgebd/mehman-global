"use client";

import { useActionState } from "react";

import {
  changePasswordFormAction,
  requestResetFormAction,
  setPasswordFormAction,
  type FormState,
} from "@/actions/auth";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { PASSWORD_MIN } from "@/lib/password-policy";

/**
 * The three password forms — docs/07 section 2.
 *
 * Together in one file because they are the same fifteen lines three times: a
 * form action, a pending flag, a message and a list of field errors. Three
 * files would be three copies of that and three places to fix the next time the
 * state shape changes.
 *
 * All of them post the form element with `useActionState`, for the reason
 * written up in `LoginForm` — a handler that reads the inputs in JavaScript
 * loses whatever was typed before hydration, and these forms have to work on a
 * slow phone.
 *
 * The server owns the policy. A browser copy of the rules would be a second
 * place for them to drift, and it would still have to be checked on arrival.
 */
const PASSWORD_HELP = `At least ${PASSWORD_MIN} characters. A few unrelated words is the easiest way to get there.`;

function fieldError(state: FormState, field: string): { error: string } | Record<string, never> {
  const message = state?.fieldErrors?.[field]?.[0];
  return message ? { error: message } : {};
}

/* ── forgot password ────────────────────────────────────────────────────── */

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    requestResetFormAction,
    null,
  );

  if (state?.notice) return <AuthNotice tone="info">{state.notice}</AuthNotice>;

  return (
    <form action={action} className="flex flex-col gap-6">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}

      <Field
        id="email"
        label="Email"
        help="The address your account was created with."
        {...fieldError(state, "email")}
        required
      >
        {(props) => (
          <Input
            {...props}
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        )}
      </Field>

      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Email me a reset link"}
      </Button>
    </form>
  );
}

/* ── set a password from a token ────────────────────────────────────────── */

export function SetPasswordForm({ token, mode }: { token: string; mode: "reset" | "invite" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setPasswordFormAction, null);

  if (state?.notice) {
    return (
      <div className="flex flex-col gap-6">
        <AuthNotice tone="info">{state.notice}</AuthNotice>
        <ButtonLink href="/admin/login">Go to sign in</ButtonLink>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-6">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}

      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="mode" value={mode} />

      {mode === "invite" ? (
        <Field
          id="name"
          label="Your name"
          help="As it should appear on anything you publish."
          {...fieldError(state, "name")}
          required
        >
          {(props) => <Input {...props} name="name" autoComplete="name" />}
        </Field>
      ) : null}

      <Field
        id="password"
        label="New password"
        help={PASSWORD_HELP}
        {...fieldError(state, "password")}
        required
      >
        {(props) => (
          <Input {...props} name="password" type="password" autoComplete="new-password" />
        )}
      </Field>

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : mode === "reset" ? "Set new password" : "Create my account"}
      </Button>
    </form>
  );
}

/* ── change your own password ───────────────────────────────────────────── */

export function ChangePasswordForm({ redirectTo }: { redirectTo: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    changePasswordFormAction,
    null,
  );

  return (
    <form action={action} className="flex flex-col gap-6">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}

      <input type="hidden" name="redirectTo" value={redirectTo} />

      <Field
        id="currentPassword"
        label="Current password"
        {...fieldError(state, "currentPassword")}
        required
      >
        {(props) => (
          <Input
            {...props}
            name="currentPassword"
            type="password"
            autoComplete="current-password"
          />
        )}
      </Field>

      <Field
        id="password"
        label="New password"
        help={PASSWORD_HELP}
        {...fieldError(state, "password")}
        required
      >
        {(props) => (
          <Input {...props} name="password" type="password" autoComplete="new-password" />
        )}
      </Field>

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Change password"}
      </Button>
    </form>
  );
}
