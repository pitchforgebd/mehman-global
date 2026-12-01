"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import {
  signOutOthersFormAction,
  signOutSessionFormAction,
  updateNameFormAction,
  type FormState,
} from "@/actions/profile";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

/**
 * Refresh the server-rendered page once a form action reports success.
 *
 * The session table is fetched in the page component, not here, so a
 * successful sign-out leaves the Router Cache holding the list from before it
 * ran — the action itself revoked the row, but nothing told the client its
 * copy of the page is stale. `router.refresh()` is the fix the media uploader
 * already uses for the same shape of problem (`MediaUploader.tsx`); `state` is
 * null until a submit resolves, so a truthy `notice` only ever appears once,
 * right after a success, which is what makes watching it safe.
 */
function useRefreshOnSuccess(notice: string | undefined): void {
  const router = useRouter();
  useEffect(() => {
    if (notice) router.refresh();
    // `router` is stable across renders; including it in the deps array
    // below would refresh on every navigation, not only on a success.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice]);
}

/**
 * The three forms on the profile screen — docs/06 section 1.
 *
 * One file rather than three, the same call as `PasswordForms.tsx`: each is a
 * form action, a pending flag and a message, and three files would be three
 * copies of that and three places to fix when the state shape changes.
 *
 * All of them post the form element with `useActionState` rather than reading
 * the inputs in JavaScript and calling the action. The reason is written up in
 * `LoginForm`: a handler that collects values itself loses whatever was typed
 * before React hydrated, which on a slow phone is every submit. Posting the
 * element means the browser owns the values (D-102).
 */
export function NameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateNameFormAction, null);

  return (
    <form action={action} className="flex max-w-md flex-col gap-4">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <Field
        id="name"
        label="Your name"
        help="What the audit log and the account menu call you."
        {...(state?.fieldErrors?.name?.[0] ? { error: state.fieldErrors.name[0] } : {})}
        required
      >
        {(props) => (
          <Input {...props} name="name" autoComplete="name" defaultValue={name} maxLength={120} />
        )}
      </Field>

      <Button type="submit" variant="secondary" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save name"}
      </Button>
    </form>
  );
}

/**
 * Sign one other device out, from its row in the table.
 *
 * The message goes in the row rather than in a strip at the top of the screen:
 * there are as many of these forms as there are sessions, and a shared notice
 * would not say which one it was about.
 */
export function SignOutSessionForm({ sessionId }: { sessionId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    signOutSessionFormAction,
    null,
  );
  useRefreshOnSuccess(state?.notice);

  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="sessionId" value={sessionId} />
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        {pending ? "Signing out…" : "Sign out"}
      </Button>
      {state?.error ? (
        <p role="alert" className="text-xs text-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

/**
 * Sign out everywhere else.
 *
 * No hidden field saying which session to keep — the server reads that from the
 * cookie, for the reason recorded on the action. The count is passed in only so
 * the button can say what it is about to do; the server counts again.
 */
export function SignOutOthersForm({ others }: { others: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    signOutOthersFormAction,
    null,
  );
  useRefreshOnSuccess(state?.notice);

  return (
    <form action={action} className="flex flex-col gap-3">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}
      {state?.notice ? <AuthNotice tone="info">{state.notice}</AuthNotice> : null}

      <Button
        type="submit"
        variant="secondary"
        size="sm"
        disabled={pending}
        className="self-start"
        icon="signOut"
        iconPosition="start"
      >
        {pending
          ? "Signing out…"
          : `Sign out everywhere else (${others} ${others === 1 ? "device" : "devices"})`}
      </Button>
    </form>
  );
}
