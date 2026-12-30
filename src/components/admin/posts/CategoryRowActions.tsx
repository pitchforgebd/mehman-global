"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  categoryFormAction,
  deleteCategoryFormAction,
  type FormState,
} from "@/actions/post-taxonomy";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import type { CategoryOption } from "@/server/repositories/posts";
import { keepValues } from "@/lib/keep-values";

/** Edit or delete, from a category's row — the same `<details>` menu shape as `PageRowActions`. */
export function CategoryRowActions({
  category,
  canDelete,
}: {
  category: CategoryOption;
  canDelete: boolean;
}) {
  const [editing, setEditing] = useState(false);
  // The result last closed, so opening again shows the form.
  const [dismissed, setDismissed] = useState<FormState>(null);
  const [confirming, setConfirming] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);
  const router = useRouter();
  const toast = useToast();

  const [editState, editAction, editPending] = useActionState<FormState, FormData>(
    categoryFormAction,
    null,
  );
  const seenEdit = useRef<FormState>(null);
  useEffect(() => {
    if (!editState || editState === seenEdit.current) return;
    seenEdit.current = editState;
    if (editState.notice) router.refresh();
  }, [editState, router]);

  function closeEditing() {
    setEditing(false);
    setDismissed(editState);
  }

  const [deleteState, deleteAction, deletePending] = useActionState<FormState, FormData>(
    deleteCategoryFormAction,
    null,
  );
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
          <Icon name="more" size="sm" label={`Actions for ${category.name}`} />
        </summary>

        <div className="absolute end-0 top-9 z-20 w-48 rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)">
          <button
            type="button"
            onClick={() => {
              if (details.current) details.current.open = false;
              setEditing(true);
            }}
            className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-start text-sm text-ink-2 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink"
          >
            <Icon name="edit" size="sm" decorative className="text-ink-3" />
            Edit
          </button>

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
        </div>
      </details>

      <Dialog open={editing} onClose={closeEditing} title="Edit category" size="sm">
        {editState?.notice && editState !== dismissed ? (
          <div className="flex flex-col gap-4">
            <AuthNotice tone="info">{editState.notice}</AuthNotice>
            <Button type="button" variant="secondary" onClick={closeEditing}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={keepValues(editAction)} className="flex flex-col gap-6">
            <input type="hidden" name="id" value={category.id} />
            {editState?.error ? <AuthNotice tone="error">{editState.error}</AuthNotice> : null}

            <Field
              id="edit-category-name"
              label="Name"
              required
              {...(editState?.fieldErrors?.name?.[0]
                ? { error: editState.fieldErrors.name[0] }
                : {})}
            >
              {(props) => <Input {...props} name="name" defaultValue={category.name} />}
            </Field>

            <Field id="edit-category-slug" label="Address">
              {(props) => <Input {...props} name="slug" defaultValue={category.slug} />}
            </Field>

            <Field id="edit-category-description" label="Description">
              {(props) => (
                <Textarea
                  {...props}
                  name="description"
                  defaultValue={category.description ?? ""}
                  rows={2}
                  maxLength={300}
                />
              )}
            </Field>

            <Field id="edit-category-sortOrder" label="Order on the filter chips">
              {(props) => (
                <Input
                  {...props}
                  name="sortOrder"
                  type="number"
                  min={0}
                  max={999}
                  defaultValue={category.sortOrder}
                />
              )}
            </Field>

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={editPending}>
                {editPending ? "Saving…" : "Save"}
              </Button>
              <Button type="button" variant="ghost" onClick={closeEditing}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete this category"
        description={`"${category.name}" will be removed from every post that uses it. ${category.postCount > 0 ? `${category.postCount} post${category.postCount === 1 ? "" : "s"} currently ${category.postCount === 1 ? "has" : "have"} it.` : ""} This cannot be undone.`}
        size="sm"
      >
        <form
          action={(formData: FormData) => {
            setConfirming(false);
            deleteAction(formData);
          }}
          className="flex flex-col gap-6"
        >
          <input type="hidden" name="id" value={category.id} />
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={deletePending}>
              {deletePending ? "Deleting…" : "Delete the category"}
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
