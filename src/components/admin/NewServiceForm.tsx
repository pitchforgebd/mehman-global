"use client";

import { useActionState, useState } from "react";

import { newServiceFormAction, type FormState } from "@/actions/pages";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";

/**
 * "Add service" on `/admin/services` — docs/06 section 1.
 *
 * One field, not `NewPageForm`'s three: a service is always `template:
 * "SERVICE"` with `isServicePage: true` (`newServiceFormAction`), so there is
 * nothing to pick here — just a title, the same way `NewPageForm` asks for
 * one before anything else exists to look at. Icon, summary and order are
 * filled on the created page's own Settings tab, same as `ServiceOrderList`'s
 * own description already tells the admin.
 */
export function NewServiceForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(newServiceFormAction, null);

  return (
    <>
      <Button type="button" icon="plus" iconPosition="start" onClick={() => setOpen(true)}>
        Add service
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Add service"
        description="Starts empty and unpublished, listed here right away. Add its icon, summary and content on the page editor."
        size="sm"
      >
        <form action={action} className="flex flex-col gap-6">
          {state?.error ? (
            <p
              role="alert"
              className="rounded-sm border-l-2 border-danger bg-paper-2 px-4 py-3 text-sm text-ink"
            >
              {state.error}
            </p>
          ) : null}

          <Field
            id="new-service-title"
            label="Title"
            required
            {...(state?.fieldErrors?.title?.[0] ? { error: state.fieldErrors.title[0] } : {})}
          >
            {(props) => <Input {...props} name="title" autoComplete="off" />}
          </Field>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={pending}>
              {pending ? "Creating…" : "Create the service"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
