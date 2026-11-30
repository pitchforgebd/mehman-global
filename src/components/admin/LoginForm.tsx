"use client";

import { useActionState } from "react";

import { loginFormAction, type FormState } from "@/actions/auth";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { TextLink } from "@/components/ui/Link";

/**
 * Sign in — docs/07 section 2.
 *
 * A real `<form action={…}>`, not a submit handler that reads the inputs in
 * JavaScript. The first version did the latter and lost whatever had been typed
 * before React hydrated: on the iPhone 13 profile the suite filled both fields
 * and the server received an **empty** email, every run, because hydration
 * landed between the two and reset the uncontrolled input. A real phone on a
 * slow connection does that to a real person.
 *
 * Posting the form element also means this page works with JavaScript off, the
 * standard the public pages are already held to, and the redirect comes from the
 * server rather than from `window.location`.
 *
 * No react-hook-form and no zod in this bundle. The form is two fields and a
 * checkbox, every answer comes from the server, and the one check worth making
 * in the browser — "is this an email" — `type="email"` already makes.
 */
export function LoginForm({ next }: { next?: string | undefined }) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginFormAction, null);

  return (
    <form action={action} className="flex flex-col gap-6">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}

      {next ? <input type="hidden" name="next" value={next} /> : null}

      <Field id="email" label="Email" required>
        {(props) => (
          <Input
            {...props}
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            // Kept after a failed attempt, so a mistyped password does not cost
            // the address as well.
            defaultValue={state?.email ?? ""}
          />
        )}
      </Field>

      <Field id="password" label="Password" required>
        {(props) => (
          <Input {...props} name="password" type="password" autoComplete="current-password" />
        )}
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Checkbox id="remember" name="remember" label="Keep me signed in on this device" />
        <TextLink href="/admin/forgot-password">Forgot your password?</TextLink>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
