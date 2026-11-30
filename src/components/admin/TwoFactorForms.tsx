"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";

import { disableOwnTotp, enableOwnTotp, twoFactorFormAction, type FormState } from "@/actions/auth";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button, ButtonLink } from "@/components/ui/Button";
import { DataLabel } from "@/components/ui/DataLabel";
import { Field, Input } from "@/components/ui/Field";

/** One field of a form, as text — a `File` is treated as absent. */
function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

/**
 * The second step of a sign-in — docs/07 section 2.
 *
 * One field that takes either the six digits from an authenticator or a
 * recovery code, because asking which one somebody is about to type is a choice
 * nobody wants to make while locked out. The server tells them apart by shape
 * and answers the same way for both.
 *
 * `inputMode="numeric"` and `autoComplete="one-time-code"` so a phone opens the
 * number pad and offers the code from the notification.
 */
export function TwoFactorForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(twoFactorFormAction, null);

  return (
    <form action={action} className="flex flex-col gap-6">
      {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}

      <Field
        id="code"
        label="Authentication code"
        help="Six digits from your authenticator, or one of your recovery codes."
        required
      >
        {(props) => (
          <Input
            {...props}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            className="font-mono tracking-[0.2em]"
          />
        )}
      </Field>

      <Button type="submit" disabled={pending}>
        {pending ? "Checking…" : "Continue"}
      </Button>
    </form>
  );
}

/**
 * Turning the second factor on and off, and the one view of the recovery codes.
 *
 * The secret is rendered into the page because it has to be — an authenticator
 * scans it — and travels back on submit. Nothing is stored until the typed code
 * verifies against it, so an account cannot end up with a second factor nobody
 * can produce, which would need a database edit to undo.
 *
 * The codes are shown once. There is no "show them again": they are stored as
 * scrypt hashes, so nobody, us included, can read them back.
 */
export function TotpSetupForm({
  secret,
  qrDataUrl,
  enabled,
}: {
  secret: string;
  qrDataUrl: string;
  enabled: boolean;
}) {
  const router = useRouter();
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (codes) {
    return (
      <div className="flex flex-col gap-6">
        <AuthNotice tone="info">
          Two-factor authentication is on. Keep these recovery codes somewhere safe — each one signs
          you in once if you lose your phone, and this is the only time they are shown.
        </AuthNotice>
        <ul className="grid grid-cols-2 gap-2 rounded-sm border border-rule bg-paper-2 p-4">
          {codes.map((code) => (
            <li key={code} className="font-mono text-sm tracking-wider text-ink tabular-nums">
              {code}
            </li>
          ))}
        </ul>
        <ButtonLink href="/admin" variant="secondary">
          Back to the dashboard
        </ButtonLink>
      </div>
    );
  }

  if (enabled) {
    return (
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          const password = text(new FormData(event.currentTarget), "password");
          setError(null);
          setBusy(true);
          void disableOwnTotp({ password }).then((result) => {
            setBusy(false);
            if (!result.ok) setError(result.error);
            // A client navigation is right here: turning the second factor off
            // does not change the session cookie, so there is nothing a fresh
            // document would pick up that `refresh()` does not.
            else {
              router.push("/admin");
              router.refresh();
            }
          });
        }}
      >
        {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}

        <p className="text-sm text-ink-2">
          Two-factor authentication is on for this account. Turning it off needs your password, so a
          borrowed session cannot do it.
        </p>

        <Field id="password" label="Your password" required>
          {(props) => (
            <Input {...props} name="password" type="password" autoComplete="current-password" />
          )}
        </Field>

        <Button type="submit" variant="secondary" disabled={busy}>
          {busy ? "Turning off…" : "Turn off two-factor authentication"}
        </Button>
      </form>
    );
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const code = text(new FormData(event.currentTarget), "code");
        setError(null);
        setBusy(true);
        void enableOwnTotp({ secret, code }).then((result) => {
          setBusy(false);
          if (!result.ok) setError(result.error);
          else setCodes(result.data.recoveryCodes);
        });
      }}
    >
      {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
        {/* Encoded on the server as a data URL, so there is no canvas, no
            second request and no QR library in the bundle — and no
            `dangerouslySetInnerHTML`, which CLAUDE.md bans outside JSON-LD. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URL;
            next/image would route it through a loader that cannot fetch it. */}
        <img
          src={qrDataUrl}
          alt="QR code to add this account to an authenticator app"
          width={220}
          height={220}
          className="shrink-0 rounded-sm border border-rule bg-paper p-2"
        />
        <div className="flex flex-col gap-2">
          <DataLabel>Or type it in</DataLabel>
          <code className="font-mono text-sm break-all text-ink-2">{secret}</code>
          <p className="text-sm text-ink-3">
            Scan the square with Google Authenticator, 1Password or any other authenticator, then
            enter the six digits it shows.
          </p>
        </div>
      </div>

      <Field id="code" label="Six-digit code" required>
        {(props) => (
          <Input
            {...props}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            spellCheck={false}
            className="font-mono tracking-[0.2em]"
          />
        )}
      </Field>

      <Button type="submit" disabled={busy}>
        {busy ? "Checking…" : "Turn on two-factor authentication"}
      </Button>
    </form>
  );
}
