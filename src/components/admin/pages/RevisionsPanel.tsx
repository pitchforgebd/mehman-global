"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";

import {
  listPageRevisionsAction,
  restoreRevisionFormAction,
  type FormState,
} from "@/actions/page-publish";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { cx } from "@/lib/cx";
import type { RevisionRow } from "@/server/repositories/pages";

/**
 * The Revisions disclosure — docs/04 section 6.
 *
 * `page.server.tsx` hands this only `revisionCount` (the one load that page
 * already did), so the list itself is fetched here, on open, through
 * `listPageRevisionsAction` — the same on-demand pattern `LinkValuePicker`
 * uses for its searches. The page's own id comes from the route rather than a
 * second prop, via `useParams`, since this component's call site is not this
 * stage's to edit.
 *
 * A `<details>` disclosure for the list, not a modal — `UserRowActions`' own
 * reasoning applies here too: opening a second native `<dialog>` while one is
 * already open is exactly the nesting this avoids. Only the restore
 * confirmation is a real modal, and never more than one at a time.
 */
export function RevisionsPanel({ revisionCount }: { revisionCount: number }) {
  // `useParams()` is typed against the whole route tree, which makes its
  // return type too wide for `no-unsafe-assignment` to trust without an
  // assertion — the one thing on this page that can only ever be the single
  // string segment this route is nested under.
  const params = useParams();
  const pageId = params.id as string;

  const [revisions, setRevisions] = useState<RevisionRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [restoreId, setRestoreId] = useState<string | null>(null);
  const details = useRef<HTMLDetailsElement>(null);
  const toast = useToast();

  const [state, action, pending] = useActionState<FormState, FormData>(
    restoreRevisionFormAction,
    null,
  );

  function load() {
    if (revisions !== null) return;
    void listPageRevisionsAction({ pageId }).then((result) => {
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
      // `router.refresh()` alone is not enough here, unlike `SettingsTab`'s
      // slug change: it re-fetches this route's server-rendered props, but
      // `ContentTab` is a mounted client component whose `sections` state is
      // seeded from its `initialSections` prop only once, on mount — a
      // refreshed prop an already-mounted component never reads again. Left
      // that way, the editor's own next autosave would write the stale,
      // pre-restore sections straight back over what was just restored. A
      // full reload is what actually remounts it; delayed briefly so the
      // toast above is still the thing the editor sees happen.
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
        title="This page has never been published."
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
                    {revision.note ? (
                      <p className="truncate text-xs text-ink-3">{revision.note}</p>
                    ) : null}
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
          description={`Replace the current draft's sections with the version from ${new Date(chosen.createdAt).toLocaleString()}. This does not publish — publish again afterward to make it live.`}
          size="sm"
        >
          <form
            action={(formData: FormData) => {
              setRestoreId(null);
              action(formData);
            }}
            className="flex flex-col gap-6"
          >
            <input type="hidden" name="pageId" value={pageId} />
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
