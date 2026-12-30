"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { importRedirectsFormAction, type FormState } from "@/actions/redirects";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, FileInput } from "@/components/ui/Field";
import { keepValues } from "@/lib/keep-values";

/**
 * CSV import — the file's own column header row decides the field order
 * (`parseCsv`), and `importRedirectsCsv` accepts either case for each column
 * name, so the file this dialog produces via "Export CSV" re-imports as-is.
 */
export function ImportRedirectsForm() {
  const [open, setOpen] = useState(false);
  // The result last closed, so opening again starts a new form.
  const [dismissed, setDismissed] = useState<FormState>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(
    importRedirectsFormAction,
    null,
  );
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
      <Button
        type="button"
        variant="secondary"
        icon="upload"
        iconPosition="start"
        onClick={() => setOpen(true)}
      >
        Import CSV
      </Button>

      <Dialog
        open={open}
        onClose={close}
        title="Import redirects"
        description={`Columns: From, To, Status, Active, Note. A row whose "From" matches an existing redirect updates it.`}
        size="sm"
      >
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

            <Field id="import-redirects-file" label="CSV file" required>
              {(props) => <FileInput {...props} name="file" accept=".csv,text/csv" />}
            </Field>

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={pending}>
                {pending ? "Importing…" : "Import"}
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
