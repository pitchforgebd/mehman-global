"use client";

import { useActionState, useState } from "react";

import { newPostFormAction, type FormState } from "@/actions/posts";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

/**
 * Create a post — the same shape as `NewPageForm.tsx`: a title only, a
 * redirect into the editor on success. Everything else is suggested
 * (`createPost`'s auto-slug) or starts empty.
 */
export function NewPostForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(newPostFormAction, null);

  return (
    <>
      <Button type="button" icon="plus" iconPosition="start" onClick={() => setOpen(true)}>
        New post
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="New post"
        description="Starts empty and unpublished. Add the body and taxonomy once it is created."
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
            id="new-post-title"
            label="Title"
            required
            {...(state?.fieldErrors?.title?.[0] ? { error: state.fieldErrors.title[0] } : {})}
          >
            {(props) => <Input {...props} name="title" autoComplete="off" />}
          </Field>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={pending}>
              {pending ? "Creating…" : "Create the post"}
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
