"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { categoryFormAction, type FormState } from "@/actions/post-taxonomy";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

/**
 * Create a category — name, an optional slug override, a description, and
 * where it sorts. Success swaps the dialog's body for a notice with its own
 * "Done" button — the same pattern `InviteUserForm.tsx` uses — rather than
 * closing the dialog from inside the effect that notices success: a setState
 * call synchronous inside an effect body is the thing `react-hooks/set-state-
 * in-effect` exists to catch, and the fix is the same either way, letting the
 * person reading the result choose when to stop looking at it.
 */
export function NewCategoryForm() {
  const [open, setOpen] = useState(false);
  // The result last closed, so opening again starts a new form.
  const [dismissed, setDismissed] = useState<FormState>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(categoryFormAction, null);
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
        New category
      </Button>

      <Dialog open={open} onClose={close} title="New category" size="sm">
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
              id="new-category-name"
              label="Name"
              required
              {...(state?.fieldErrors?.name?.[0] ? { error: state.fieldErrors.name[0] } : {})}
            >
              {(props) => <Input {...props} name="name" autoComplete="off" />}
            </Field>

            <Field
              id="new-category-slug"
              label="Address"
              help="Leave blank to suggest one from the name."
            >
              {(props) => <Input {...props} name="slug" autoComplete="off" />}
            </Field>

            <Field id="new-category-description" label="Description">
              {(props) => <Textarea {...props} name="description" rows={2} maxLength={300} />}
            </Field>

            <Field id="new-category-sortOrder" label="Order on the filter chips">
              {(props) => (
                <Input
                  {...props}
                  name="sortOrder"
                  type="number"
                  min={0}
                  max={999}
                  defaultValue={0}
                />
              )}
            </Field>

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={pending}>
                {pending ? "Creating…" : "Create the category"}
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
