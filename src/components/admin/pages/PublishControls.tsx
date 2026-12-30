"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  publishPageFormAction,
  unpublishPageFormAction,
  type FormState,
} from "@/actions/page-publish";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { flushDraft } from "@/components/admin/pages/draft-saves";
import { StatusPill } from "@/components/admin/Shell";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Textarea } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import type { PageDetail } from "@/server/repositories/pages";

/**
 * The status pill and the Publish / Unpublish controls — docs/04 section 6.
 *
 * The pill reads three states straight off the row: Draft, Published, or
 * Changed since publish (`hasUnpublishedChanges` once a page has gone live at
 * least once). Publish snapshots the draft into a revision and goes live;
 * Unpublish only flips `status` back to Draft, so the draft and every past
 * revision are untouched and the next Publish does not start from nothing.
 */
export function PublishControls({ page, canPublish }: { page: PageDetail; canPublish: boolean }) {
  const [confirm, setConfirm] = useState<"publish" | "unpublish" | null>(null);
  const router = useRouter();
  const toast = useToast();

  const [publishState, publishForm, publishPending] = useActionState<FormState, FormData>(
    publishPageFormAction,
    null,
  );
  const seenPublish = useRef<FormState>(null);
  useEffect(() => {
    if (!publishState || publishState === seenPublish.current) return;
    seenPublish.current = publishState;
    if (publishState.notice) {
      toast(publishState.notice);
      router.refresh();
    } else if (publishState.error) toast(publishState.error, "error");
  }, [publishState, toast, router]);

  const [unpublishState, unpublishForm, unpublishPending] = useActionState<FormState, FormData>(
    unpublishPageFormAction,
    null,
  );
  const seenUnpublish = useRef<FormState>(null);
  useEffect(() => {
    if (!unpublishState || unpublishState === seenUnpublish.current) return;
    seenUnpublish.current = unpublishState;
    if (unpublishState.notice) {
      toast(unpublishState.notice);
      router.refresh();
    } else if (unpublishState.error) toast(unpublishState.error, "error");
  }, [unpublishState, toast, router]);

  const label =
    page.status !== "PUBLISHED"
      ? "Draft"
      : page.hasUnpublishedChanges
        ? "Changed since publish"
        : "Published";
  const tone =
    page.status !== "PUBLISHED" ? "neutral" : page.hasUnpublishedChanges ? "warning" : "success";

  return (
    <div className="flex items-center gap-3">
      <StatusPill tone={tone}>{label}</StatusPill>

      {canPublish ? (
        <>
          <Button type="button" size="sm" onClick={() => setConfirm("publish")}>
            Publish
          </Button>
          {page.status === "PUBLISHED" ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirm("unpublish")}>
              Unpublish
            </Button>
          ) : null}
        </>
      ) : null}

      <Dialog
        open={confirm === "publish"}
        onClose={() => setConfirm(null)}
        title="Publish this page"
        description="Visitors see this draft within a few seconds. A revision is saved first, so you can always go back to what is live now."
        size="sm"
      >
        <form
          action={async (formData: FormData) => {
            // What was typed in the last seconds may not be saved yet.
            if (!(await flushDraft())) {
              setConfirm(null);
              toast("Your last changes could not be saved, so nothing was published.", "error");
              return;
            }
            setConfirm(null);
            startTransition(() => publishForm(formData));
          }}
          className="flex flex-col gap-6"
        >
          <input type="hidden" name="id" value={page.id} />

          {publishState?.error ? <AuthNotice tone="error">{publishState.error}</AuthNotice> : null}

          <Field
            id="publish-note"
            label="Note (optional)"
            help="Shown later in the revision history."
          >
            {(props) => <Textarea {...props} name="note" rows={2} maxLength={160} />}
          </Field>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={publishPending}>
              {publishPending ? "Publishing…" : "Publish"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={confirm === "unpublish"}
        onClose={() => setConfirm(null)}
        title="Unpublish this page"
        description="Visitors see a 404 until it is published again. The draft and every revision are kept."
        size="sm"
      >
        <form
          action={(formData: FormData) => {
            setConfirm(null);
            unpublishForm(formData);
          }}
          className="flex flex-col gap-6"
        >
          <input type="hidden" name="id" value={page.id} />

          {unpublishState?.error ? (
            <AuthNotice tone="error">{unpublishState.error}</AuthNotice>
          ) : null}

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={unpublishPending}>
              {unpublishPending ? "Working…" : "Unpublish"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
