"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { deletePostFormAction, type FormState } from "@/actions/posts";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * Delete, from a post's row — the same shape as `PageRowActions.tsx`, minus
 * duplicate: the task brief marks it not required for posts, and a one-item
 * menu is simpler as a plain confirm-guarded button than as a `<details>`
 * disclosure around a single item.
 */
export function PostRowActions({ id, title }: { id: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [deleteState, deleteAction, deletePending] = useActionState<FormState, FormData>(
    deletePostFormAction,
    null,
  );
  const toast = useToast();
  const router = useRouter();

  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!deleteState || deleteState === seen.current) return;
    seen.current = deleteState;
    if (deleteState.notice) {
      toast(deleteState.notice);
      router.refresh();
    } else if (deleteState.error) toast(deleteState.error, "error");
  }, [deleteState, toast, router]);

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={cx(
          "flex h-8 w-8 items-center justify-center rounded-sm text-ink-3",
          "transition-colors duration-(--dur-fast) hover:bg-danger/10 hover:text-danger",
        )}
      >
        <Icon name="trash" size="sm" label={`Delete ${title}`} />
      </button>

      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete this post"
        description={`"${title}" will be removed, along with its revisions. This cannot be undone.`}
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
              {deletePending ? "Deleting…" : "Delete the post"}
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
