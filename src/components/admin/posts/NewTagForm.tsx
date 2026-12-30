"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { tagFormAction, type FormState } from "@/actions/post-taxonomy";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

/**
 * Create a tag — name and an optional slug override. Success swaps the
 * dialog's body for a notice with its own "Done" button, the same pattern
 * `NewCategoryForm.tsx` uses and for the same reason.
 */
export function NewTagForm() {
  const [open, setOpen] = useState(false);
  // The result last closed, so opening again starts a new form.
  const [dismissed, setDismissed] = useState<FormState>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(tagFormAction, null);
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
  }

  return (
    <>
      <Button type="button" icon="plus" iconPosition="start" onClick={() => setOpen(true)}>
        New tag
      </Button>

      <Dialog open={open} onClose={close} title="New tag" size="sm">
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
              id="new-tag-name"
              label="Name"
              required
              {...(state?.fieldErrors?.name?.[0] ? { error: state.fieldErrors.name[0] } : {})}
            >
              {(props) => <Input {...props} name="name" autoComplete="off" />}
            </Field>

            <Field
              id="new-tag-slug"
              label="Address"
              help="Leave blank to suggest one from the name."
            >
              {(props) => <Input {...props} name="slug" autoComplete="off" />}
            </Field>

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={pending}>
                {pending ? "Creating…" : "Create the tag"}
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
