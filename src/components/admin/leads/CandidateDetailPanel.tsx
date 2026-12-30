"use client";

import { useActionState, useEffect, useRef, type FormEvent } from "react";

import { candidateFormAction, type FormState } from "@/actions/candidates";
import { Button } from "@/components/ui/Button";
import { Field, Select, Textarea } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { CANDIDATE_STATUSES, CANDIDATE_STATUS_LABEL } from "@/lib/candidate-status";
import { keepValues } from "@/lib/keep-values";

/**
 * The candidate detail page's status/assign/note/reply/rate/spam forms —
 * docs/10 section 6, Phase 8b. One `useActionState`/dispatcher shared by all
 * of them, the same shape `UserRowActions` uses for its own several intents,
 * since each is a small, independent `<form onSubmit={send}>` rather than
 * one form with several submit buttons.
 */

export function CandidateDetailPanel({
  candidateId,
  status,
  assignedToId,
  rating,
  assignable,
}: {
  candidateId: string;
  status: string;
  assignedToId: string | null;
  rating: number | null;
  assignable: readonly { readonly id: string; readonly name: string }[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(candidateFormAction, null);
  const toast = useToast();
  /** Which of the forms was sent last. */
  const intent = useRef<FormDataEntryValue | null>(null);
  function send(event: FormEvent<HTMLFormElement>) {
    keepValues((data) => {
      intent.current = data.get("intent");
      action(data);
    })(event);
  }
  const noteForm = useRef<HTMLFormElement>(null);
  const replyForm = useRef<HTMLFormElement>(null);

  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    if (state.notice) {
      toast(state.notice);
      // Only the form that went through is emptied.
      if (intent.current === "note") noteForm.current?.reset();
      if (intent.current === "reply") replyForm.current?.reset();
    } else if (state.error) toast(state.error, "error");
  }, [state, toast]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end gap-4">
        <form onSubmit={send} className="flex items-end gap-3">
          <input type="hidden" name="id" value={candidateId} />
          <input type="hidden" name="intent" value="status" />
          <Field id="status" label="Status" className="w-48">
            {(props) => (
              <Select {...props} name="status" defaultValue={status}>
                {CANDIDATE_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {CANDIDATE_STATUS_LABEL[value]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button type="submit" variant="secondary" size="sm" disabled={pending}>
            Save
          </Button>
        </form>

        <form onSubmit={send} className="flex items-end gap-3">
          <input type="hidden" name="id" value={candidateId} />
          <input type="hidden" name="intent" value="assign" />
          <Field id="userId" label="Assigned to" className="w-48">
            {(props) => (
              <Select {...props} name="userId" defaultValue={assignedToId ?? ""}>
                <option value="">Unassigned</option>
                {assignable.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button type="submit" variant="secondary" size="sm" disabled={pending}>
            Save
          </Button>
        </form>

        <form onSubmit={send} className="flex items-end gap-3">
          <input type="hidden" name="id" value={candidateId} />
          <input type="hidden" name="intent" value="rate" />
          <Field id="rating" label="Rating" className="w-32">
            {(props) => (
              <Select {...props} name="rating" defaultValue={rating ? String(rating) : ""}>
                <option value="" disabled>
                  Rate 1-5
                </option>
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button type="submit" variant="secondary" size="sm" disabled={pending}>
            Save
          </Button>
        </form>

        <form onSubmit={send}>
          <input type="hidden" name="id" value={candidateId} />
          <input type="hidden" name="intent" value="spam" />
          <Button type="submit" variant="ghost" size="sm" disabled={pending}>
            Mark as spam
          </Button>
        </form>
      </div>

      <form ref={noteForm} onSubmit={send} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={candidateId} />
        <input type="hidden" name="intent" value="note" />
        <Field id="note-body" label="Add a note">
          {(props) => <Textarea {...props} name="body" rows={3} />}
        </Field>
        <div>
          <Button type="submit" variant="secondary" size="sm" disabled={pending}>
            Add note
          </Button>
        </div>
      </form>

      <form ref={replyForm} onSubmit={send} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={candidateId} />
        <input type="hidden" name="intent" value="reply" />
        <Field id="reply-body" label="Reply by email">
          {(props) => <Textarea {...props} name="body" rows={4} />}
        </Field>
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Sending…" : "Send reply"}
          </Button>
        </div>
      </form>
    </div>
  );
}
