"use client";

import { useActionState, useState } from "react";

import {
  changePasswordFormAction,
  requestResetFormAction,
  setPasswordFormAction,
  type FormState,
} from "@/actions/auth";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { PASSWORD_MIN, passwordProblem } from "@/lib/password-policy";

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

/**
 * Check the policy in the browser before the round trip.
 *
 * Not a second copy of the rules: it is the same `passwordProblem` the server
 * runs, which is why the policy lives in `src/lib` and not in `src/server`. The
 * server still checks — this only saves a submit.
 *
 * It saves a real annoyance. A failed submit clears both password fields,
 * because a password must never be echoed back into the markup, so a rejected
 * new password costs you the current one as well — and the current one here is
 * a 32-character string the installer printed.
 *
 * `preventDefault` only when there is a problem, so the form still posts
 * normally with no JavaScript and before hydration, and the server answers.
 */
function guardSubmit(
  event: React.FormEvent<HTMLFormElement>,
  email: string | undefined,
  show: (message: string | null) => void,
): boolean {
  const form = new FormData(event.currentTarget);
  const password = form.get("password");
  const problem =
    typeof password === "string" ? passwordProblem(password, email ?? undefined) : null;

  show(problem);
  if (problem) {
    event.preventDefault();
    return false;
  }
  return true;
}

function fieldError(
  state: FormState,
  field: string,
  local?: string | null,
): { error: string } | Record<string, never> {
  // The browser's answer wins while it is showing: it is the newer of the two,
  // and after a client-side rejection the server has not seen this attempt.
  const message = local ?? state?.fieldErrors?.[field]?.[0];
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

export function SetPasswordForm({
  token,
  mode,
  email,
}: {
  token: string;
  mode: "reset" | "invite";
  email?: string | undefined;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(setPasswordFormAction, null);
  const [localProblem, setLocalProblem] = useState<string | null>(null);

  if (state?.notice) {
    return (
      <div className="flex flex-col gap-6">
        <AuthNotice tone="info">{state.notice}</AuthNotice>
        <ButtonLink href="/admin/login">Go to sign in</ButtonLink>
      </div>
    );
  }

  return (
    <form
      action={action}
      onSubmit={(event) => guardSubmit(event, email, setLocalProblem)}
      className="flex flex-col gap-6"
    >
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
        {...fieldError(state, "password", localProblem)}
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

export function ChangePasswordForm({ redirectTo, email }: { redirectTo: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    changePasswordFormAction,
    null,
  );
  const [localProblem, setLocalProblem] = useState<string | null>(null);

  return (
    <form
      action={action}
      onSubmit={(event) => guardSubmit(event, email, setLocalProblem)}
      className="flex flex-col gap-6"
    >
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
        {...fieldError(state, "password", localProblem)}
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
