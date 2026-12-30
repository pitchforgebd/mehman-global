"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { redirectFormAction, type FormState } from "@/actions/redirects";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

const STATUS_OPTIONS = [
  { value: "301", label: "301 — Moved permanently" },
  { value: "302", label: "302 — Found (temporary)" },
  { value: "307", label: "307 — Temporary redirect" },
  { value: "308", label: "308 — Permanent redirect" },
  { value: "410", label: "410 — Gone" },
];

/**
 * Create a redirect. Opens pre-filled with `?from=` from the 404 monitor's
 * "Create a redirect" link (docs/08 section B5) — the same GET-prefill shape
 * every other "jump here with context" link in this admin already uses, so
 * no separate action was needed to wire the two screens together.
 */
export function NewRedirectForm() {
  const searchParams = useSearchParams();
  const prefillFrom = searchParams.get("from") ?? "";
  const [open, setOpen] = useState(() => Boolean(prefillFrom));
  const [state, action, pending] = useActionState<FormState, FormData>(redirectFormAction, null);
  // The result last closed, so opening again starts a new form.
  const [dismissed, setDismissed] = useState<FormState>(null);
  const router = useRouter();

  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    if (state.notice) router.refresh();
  }, [state, router]);

  function close() {
    setOpen(false);
    setDismissed(state);
    if (prefillFrom) router.replace("/admin/seo/redirects");
  }

  return (
    <>
      <Button type="button" icon="plus" iconPosition="start" onClick={() => setOpen(true)}>
        New redirect
      </Button>

      <Dialog open={open} onClose={close} title="New redirect" size="sm">
        {state?.notice && state !== dismissed ? (
          <div className="flex flex-col gap-4">
            <AuthNotice tone="info">{state.notice}</AuthNotice>
            <Button type="button" variant="secondary" onClick={close}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={keepValues(action)} className="flex flex-col gap-6">
            {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}

            <Field
              id="new-redirect-from"
              label="From"
              required
              help="The old address, starting with /."
              {...(state?.fieldErrors?.fromPath?.[0]
                ? { error: state.fieldErrors.fromPath[0] }
                : {})}
            >
              {(props) => (
                <Input
                  {...props}
                  name="fromPath"
                  autoComplete="off"
                  placeholder="/old-page"
                  defaultValue={prefillFrom}
                />
              )}
            </Field>

            <Field
              id="new-redirect-to"
              label="To"
              required
              help="The new address, or a full https:// URL. Ignored for 410 Gone."
              {...(state?.fieldErrors?.toPath?.[0] ? { error: state.fieldErrors.toPath[0] } : {})}
            >
              {(props) => (
                <Input {...props} name="toPath" autoComplete="off" placeholder="/new-page" />
              )}
            </Field>

            <Field id="new-redirect-status" label="Type">
              {(props) => (
                <Select {...props} name="statusCode" defaultValue="301">
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <Checkbox id="new-redirect-active" name="isActive" defaultChecked label="Active" />

            <Field id="new-redirect-note" label="Note" help="Why this exists — for other editors.">
              {(props) => <Textarea {...props} name="note" rows={2} />}
            </Field>

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={pending}>
                {pending ? "Creating…" : "Create the redirect"}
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
