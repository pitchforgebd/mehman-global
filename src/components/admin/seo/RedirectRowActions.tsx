"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { deleteRedirectFormAction, redirectFormAction, type FormState } from "@/actions/redirects";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import type { RedirectListRow } from "@/server/seo/redirects";
import { keepValues } from "@/lib/keep-values";

const STATUS_OPTIONS = [
  { value: "301", label: "301 — Moved permanently" },
  { value: "302", label: "302 — Found (temporary)" },
  { value: "307", label: "307 — Temporary redirect" },
  { value: "308", label: "308 — Permanent redirect" },
  { value: "410", label: "410 — Gone" },
];

/**
 * Edit, delete, and — only when `listRedirectsWithChainInfo` found this row
 * chains through another active redirect — a one-click "collapse" that
 * re-saves it pointed straight at the chain's final stop (docs/08 section
 * B5's "warn, then offer to collapse", the design decision Stage 2 made:
 * the row is never blocked from saving on its own, since a two-hop chain is
 * slower, not broken).
 */
export function RedirectRowActions({ redirect }: { redirect: RedirectListRow }) {
  const [editing, setEditing] = useState(false);
  // The result last closed, so opening again shows the form.
  const [dismissed, setDismissed] = useState<FormState>(null);
  const [confirming, setConfirming] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);
  const router = useRouter();
  const toast = useToast();

  const [editState, editAction, editPending] = useActionState<FormState, FormData>(
    redirectFormAction,
    null,
  );
  const seenEdit = useRef<FormState>(null);
  useEffect(() => {
    if (!editState || editState === seenEdit.current) return;
    seenEdit.current = editState;
    if (editState.notice) router.refresh();
  }, [editState, router]);

  const [collapseState, collapseAction, collapsePending] = useActionState<FormState, FormData>(
    redirectFormAction,
    null,
  );
  const seenCollapse = useRef<FormState>(null);
  useEffect(() => {
    if (!collapseState || collapseState === seenCollapse.current) return;
    seenCollapse.current = collapseState;
    if (collapseState.notice) {
      toast(`Now points straight at "${redirect.finalPath}".`);
      router.refresh();
    } else if (collapseState.error) toast(collapseState.error, "error");
  }, [collapseState, redirect.finalPath, toast, router]);

  const [deleteState, deleteAction, deletePending] = useActionState<FormState, FormData>(
    deleteRedirectFormAction,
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

  function closeEditing() {
    setEditing(false);
    setDismissed(editState);
  }

  return (
    <div className="flex items-center justify-end gap-1">
      {redirect.chainWarning ? (
        <form action={collapseAction}>
          <input type="hidden" name="id" value={redirect.id} />
          <input type="hidden" name="fromPath" value={redirect.fromPath} />
          <input type="hidden" name="toPath" value={redirect.finalPath ?? ""} />
          <input type="hidden" name="statusCode" value={redirect.statusCode} />
          {redirect.isActive ? <input type="hidden" name="isActive" value="on" /> : null}
          <input type="hidden" name="note" value={redirect.note ?? ""} />
          <button
            type="submit"
            disabled={collapsePending}
            title={redirect.chainWarning}
            className="rounded-sm px-2 py-1 text-xs font-medium text-warning transition-colors duration-(--dur-fast) hover:bg-warning/10"
          >
            {collapsePending ? "Collapsing…" : "Collapse chain"}
          </button>
        </form>
      ) : null}

      <details ref={details} className="relative">
        <summary
          className={cx(
            "flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-sm",
            "text-ink-3 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink",
            "[&::-webkit-details-marker]:hidden",
          )}
        >
          <Icon name="more" size="sm" label={`Actions for ${redirect.fromPath}`} />
        </summary>

        <div className="absolute end-0 top-9 z-20 w-40 rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)">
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
            onClick={() => {
              if (details.current) details.current.open = false;
              setConfirming(true);
            }}
            className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-start text-sm text-ink-2 transition-colors duration-(--dur-fast) hover:bg-danger/10 hover:text-danger"
          >
            <Icon name="trash" size="sm" decorative className="text-ink-3" />
            Delete
          </button>
        </div>
      </details>

      <Dialog open={editing} onClose={closeEditing} title="Edit redirect" size="sm">
        {editState?.notice && editState !== dismissed ? (
          <div className="flex flex-col gap-4">
            <AuthNotice tone="info">{editState.notice}</AuthNotice>
            <Button type="button" variant="secondary" onClick={closeEditing}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={keepValues(editAction)} className="flex flex-col gap-6">
            <input type="hidden" name="id" value={redirect.id} />
            {editState?.error ? <AuthNotice tone="error">{editState.error}</AuthNotice> : null}

            <Field
              id="edit-redirect-from"
              label="From"
              required
              {...(editState?.fieldErrors?.fromPath?.[0]
                ? { error: editState.fieldErrors.fromPath[0] }
                : {})}
            >
              {(props) => <Input {...props} name="fromPath" defaultValue={redirect.fromPath} />}
            </Field>

            <Field
              id="edit-redirect-to"
              label="To"
              required
              {...(editState?.fieldErrors?.toPath?.[0]
                ? { error: editState.fieldErrors.toPath[0] }
                : {})}
            >
              {(props) => <Input {...props} name="toPath" defaultValue={redirect.toPath} />}
            </Field>

            <Field id="edit-redirect-status" label="Type">
              {(props) => (
                <Select {...props} name="statusCode" defaultValue={String(redirect.statusCode)}>
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <Checkbox
              id="edit-redirect-active"
              name="isActive"
              defaultChecked={redirect.isActive}
              label="Active"
            />

            <Field id="edit-redirect-note" label="Note">
              {(props) => (
                <Textarea {...props} name="note" rows={2} defaultValue={redirect.note ?? ""} />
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
        title="Delete this redirect"
        description={`"${redirect.fromPath}" will stop forwarding to "${redirect.toPath}". This cannot be undone.`}
        size="sm"
      >
        <form
          action={(formData: FormData) => {
            setConfirming(false);
            deleteAction(formData);
          }}
          className="flex flex-col gap-6"
        >
          <input type="hidden" name="id" value={redirect.id} />
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={deletePending}>
              {deletePending ? "Deleting…" : "Delete the redirect"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
