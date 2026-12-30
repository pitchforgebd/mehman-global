"use client";

import { useActionState, useState } from "react";

import { newPageFormAction, type FormState } from "@/actions/pages";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Input, Select } from "@/components/ui/Field";
import type { PageOption } from "@/server/repositories/pages";
import { keepValues } from "@/lib/keep-values";

/**
 * Create a page — docs/06 section 1.
 *
 * Three fields, same shape as `InviteUserForm`: a dialog rather than a route
 * of its own, because there is nothing to look at before the title is typed.
 * The slug is not asked for here — `createPage` suggests one from the title
 * and the editor's Settings tab is where it gets changed on purpose.
 */
export function NewPageForm({ parentOptions }: { parentOptions: readonly PageOption[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(newPageFormAction, null);

  return (
    <>
      <Button type="button" icon="plus" iconPosition="start" onClick={() => setOpen(true)}>
        New page
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="New page"
        description="Starts empty and unpublished. Add sections once it is created."
        size="sm"
      >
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
            id="new-page-title"
            label="Title"
            required
            {...(state?.fieldErrors?.title?.[0] ? { error: state.fieldErrors.title[0] } : {})}
          >
            {(props) => <Input {...props} name="title" autoComplete="off" />}
          </Field>

          <Field id="new-page-template" label="Template">
            {(props) => (
              <Select {...props} name="template" defaultValue="STANDARD">
                <option value="STANDARD">Standard page</option>
                <option value="SERVICE">Service</option>
                <option value="FORM">Form</option>
                <option value="LEGAL">Legal</option>
              </Select>
            )}
          </Field>

          <Field id="new-page-parent" label="Parent (for breadcrumbs)">
            {(props) => (
              <Select {...props} name="parentId" defaultValue="">
                <option value="">No parent</option>
                {parentOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.title}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={pending}>
              {pending ? "Creating…" : "Create the page"}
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
