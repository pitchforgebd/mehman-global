"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";

import {
  listPostRevisionsAction,
  restorePostRevisionFormAction,
  type FormState,
} from "@/actions/posts";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { cx } from "@/lib/cx";
import type { PostRevisionRow } from "@/server/repositories/posts";

/**
 * The Revisions disclosure for a post — the same shape as
 * `src/components/admin/pages/RevisionsPanel.tsx`, read across from pages,
 * with one real difference `restorePostRevision`'s own comment explains: a
 * post has no draft separate from its live row, so restoring a `PUBLISHED`
 * post takes effect immediately (a new revision, live right away) — only a
 * `DRAFT`/`SCHEDULED`/`ARCHIVED` post's restore is purely a draft change the
 * way a page's always is.
 */
export function RevisionsPanel({
  revisionCount,
  isPublished,
}: {
  revisionCount: number;
  /** Whether the post is currently `PUBLISHED` — changes what a restore's confirm dialog says. */
  isPublished: boolean;
}) {
  const params = useParams();
  const postId = params.id as string;

  const [revisions, setRevisions] = useState<PostRevisionRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [restoreId, setRestoreId] = useState<string | null>(null);
  const details = useRef<HTMLDetailsElement>(null);
  const toast = useToast();

  const [state, action, pending] = useActionState<FormState, FormData>(
    restorePostRevisionFormAction,
    null,
  );

  function load() {
    if (revisions !== null) return;
    void listPostRevisionsAction({ postId }).then((result) => {
      if (result.ok) setRevisions(result.data);
      else setLoadError(result.error);
    });
  }

  function chooseRestore(revisionId: string) {
    if (details.current) details.current.open = false;
    setRestoreId(revisionId);
  }

  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    if (state.notice) {
      toast(state.notice);
      // `router.refresh()` alone would re-fetch this route's server props,
      // but `PostEditorForm` is a mounted client component whose fields are
      // seeded from its `post` prop only once, on mount — a refreshed prop
      // an already-mounted component never reads again (the same issue
      // `src/components/admin/pages/RevisionsPanel.tsx` has for pages, fixed
      // there the same way). Left as `router.refresh()`, the form's own next
      // save would write the stale, pre-restore fields straight back over
      // what was just restored. A full reload actually remounts it; delayed
      // briefly so the toast above is still the thing the editor sees happen.
      window.setTimeout(() => window.location.reload(), 1200);
    } else if (state.error) toast(state.error, "error");
  }, [state, toast]);

  const chosen = revisions?.find((revision) => revision.id === restoreId) ?? null;

  if (revisionCount === 0) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        icon="history"
        disabled
        title="This post has never been published."
      >
        Revisions
      </Button>
    );
  }

  return (
    <>
      <details
        ref={details}
        className="relative"
        onToggle={(event) => {
          if (event.currentTarget.open) load();
        }}
      >
        <summary
          className={cx(
            "flex h-9 cursor-pointer list-none items-center gap-2 rounded-sm px-3 text-sm",
            "text-ink-2 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink",
            "[&::-webkit-details-marker]:hidden",
          )}
        >
          Revisions ({revisionCount})
        </summary>

        <div className="absolute end-0 top-10 z-20 w-80 rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)">
          {loadError ? <p className="px-3 py-2 text-sm text-danger">{loadError}</p> : null}
          {!loadError && revisions === null ? (
            <p className="px-3 py-2 text-sm text-ink-3">Loading…</p>
          ) : null}
          {revisions && revisions.length === 0 ? (
            <p className="px-3 py-2 text-sm text-ink-3">No revisions yet.</p>
          ) : null}
          {revisions && revisions.length > 0 ? (
            <ul className="flex max-h-80 flex-col divide-y divide-rule overflow-y-auto">
              {revisions.map((revision) => (
                <li key={revision.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="truncate text-sm text-ink">
                      {revision.createdBy?.name ?? "Unknown"}
                    </p>
                    <p className="text-xs text-ink-3">
                      {new Date(revision.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => chooseRestore(revision.id)}
                    className="shrink-0 text-sm text-brand underline underline-offset-2 hover:no-underline"
                  >
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </details>

      {chosen ? (
        <Dialog
          open={restoreId !== null}
          onClose={() => setRestoreId(null)}
          title="Restore this revision"
          description={
            isPublished
              ? `Replace this post's live content with the version from ${new Date(chosen.createdAt).toLocaleString()}. This post is Published, so visitors see the restored version right away.`
              : `Replace this post's content with the version from ${new Date(chosen.createdAt).toLocaleString()}. This post is not Published, so nothing changes for visitors until it is.`
          }
          size="sm"
        >
          <form
            action={(formData: FormData) => {
              setRestoreId(null);
              action(formData);
            }}
            className="flex flex-col gap-6"
          >
            <input type="hidden" name="postId" value={postId} />
            <input type="hidden" name="revisionId" value={chosen.id} />

            {state?.error ? <AuthNotice tone="error">{state.error}</AuthNotice> : null}

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={pending}>
                {pending ? "Restoring…" : "Restore to draft"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setRestoreId(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </Dialog>
      ) : null}
    </>
  );
}
