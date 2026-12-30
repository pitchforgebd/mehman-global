"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { deletePageFormAction, duplicatePageFormAction, type FormState } from "@/actions/pages";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * Duplicate or delete, from a page's row — docs/06 section 1.
 *
 * Two actions rather than `UserRowActions`'s five, so this skips that file's
 * generic item list and goes straight to a `<details>` menu with both of
 * them in it. Delete asks for confirmation; duplicate does not, because it
 * only ever adds a new draft and never touches the page it was copied from.
 */
export function PageRowActions({
  id,
  title,
  canDelete,
}: {
  id: string;
  title: string;
  canDelete: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [duplicateState, duplicateAction, duplicatePending] = useActionState<FormState, FormData>(
    duplicatePageFormAction,
    null,
  );
  const [deleteState, deleteAction, deletePending] = useActionState<FormState, FormData>(
    deletePageFormAction,
    null,
  );
  const toast = useToast();
  const router = useRouter();
  const details = useRef<HTMLDetailsElement>(null);

  // Two refs, not one: duplicating and deleting are different `useActionState`
  // instances, and `??` on their states would have the first one's result
  // mask a later change to the second, exactly as it would in `UserRowActions`
  // if it combined its five.
  const seenDuplicate = useRef<FormState>(null);
  useEffect(() => {
    if (!duplicateState || duplicateState === seenDuplicate.current) return;
    seenDuplicate.current = duplicateState;
    if (duplicateState.error) toast(duplicateState.error, "error");
    // Closed here, once the result is known, not from the submit button's own
    // `onClick` — collapsing an ancestor `<details>` synchronously in the same
    // click that submits the `<form>` it contains is a real way for a browser
    // to drop the pending submission before its default action fires, which is
    // exactly what made this button do nothing. A success never reaches this
    // effect at all: `duplicatePageFormAction` redirects on success, which
    // unmounts this component before `useActionState` has anything to set.
    if (details.current) details.current.open = false;
  }, [duplicateState, toast]);

  const seenDelete = useRef<FormState>(null);
  useEffect(() => {
    if (!deleteState || deleteState === seenDelete.current) return;
    seenDelete.current = deleteState;
    if (deleteState.notice) {
      toast(deleteState.notice);
      router.refresh();
    } else if (deleteState.error) toast(deleteState.error, "error");
  }, [deleteState, toast, router]);

  return (
    <>
      <details ref={details} className="relative">
        <summary
          className={cx(
            "flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-sm",
            "text-ink-3 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink",
            "[&::-webkit-details-marker]:hidden",
          )}
        >
          <Icon name="more" size="sm" label={`Actions for ${title}`} />
        </summary>

        <div className="absolute end-0 top-9 z-20 w-56 rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)">
          <form action={duplicateAction}>
            <input type="hidden" name="id" value={id} />
            <button
              type="submit"
              disabled={duplicatePending}
              className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-start text-sm text-ink-2 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink"
            >
              <Icon name="copy" size="sm" decorative className="text-ink-3" />
              {duplicatePending ? "Duplicating…" : "Duplicate"}
            </button>
          </form>

          <button
            type="button"
            disabled={!canDelete}
            onClick={() => {
              if (details.current) details.current.open = false;
              setConfirming(true);
            }}
            className={cx(
              "flex w-full items-center gap-3 rounded-sm px-3 py-2 text-start text-sm transition-colors duration-(--dur-fast)",
              canDelete
                ? "text-ink-2 hover:bg-danger/10 hover:text-danger"
                : "cursor-not-allowed text-ink-3",
            )}
          >
            <Icon name="trash" size="sm" decorative className="text-ink-3" />
            Delete
          </button>
          {!canDelete ? (
            <p className="px-3 pb-2 text-xs text-ink-3">
              This is a system page and cannot be deleted, only edited.
            </p>
          ) : null}
        </div>
      </details>

      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete this page"
        description={`"${title}" will be removed, along with its sections and revisions. This cannot be undone.`}
        size="sm"
      >
        <form
          action={(formData: FormData) => {
            setConfirming(false);
            deleteAction(formData);
          }}
          className="flex flex-col gap-6"
        >
          <input type="hidden" name="id" value={id} />
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={deletePending}>
              {deletePending ? "Deleting…" : "Delete the page"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
