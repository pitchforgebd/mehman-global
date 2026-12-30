"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { jobOrderFormAction, type FormState } from "@/actions/job-orders";
import { Button } from "@/components/ui/Button";
import { Field, Select, Textarea } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { keepValues } from "@/lib/keep-values";

/**
 * The job order detail page's status/assign/note/reply/spam/regenerate
 * forms — docs/10 section 6, Phase 8b. Same shape as `InquiryDetailPanel`
 * and `CandidateDetailPanel`.
 */
const LEAD_STATUSES = ["NEW", "IN_PROGRESS", "QUOTED", "WON", "LOST", "SPAM", "CLOSED"] as const;

export function JobOrderDetailPanel({
  jobOrderId,
  status,
  assignedToId,
  assignable,
}: {
  jobOrderId: string;
  status: string;
  assignedToId: string | null;
  assignable: readonly { readonly id: string; readonly name: string }[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(jobOrderFormAction, null);
  const toast = useToast();
  // Which of the forms was sent last. Only the one that went through is
  // emptied: saving the status must not cost a half-written note.
  const [intent, setIntent] = useState("");
  const send = keepValues((data) => {
    const sent = data.get("intent");
    setIntent(typeof sent === "string" ? sent : "");
    action(data);
  });

  const seen = useRef<FormState>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    if (state.notice) toast(state.notice);
    else if (state.error) toast(state.error, "error");
  }, [state, toast]);

  // Bumped on a successful note/reply so the two uncontrolled textareas
  // below remount empty — `Textarea` is a plain function component with no
  // forwarded ref, so clearing one by value is not an option here. Adjusted
  // during render rather than in the effect above, per React's own pattern
  // for deriving state from a prop/state change without a cascading render.
  const [resetKey, setResetKey] = useState({ note: 0, reply: 0 });
  const [lastHandled, setLastHandled] = useState<FormState>(null);
  if (state !== lastHandled) {
    setLastHandled(state);
    if (state?.notice && (intent === "note" || intent === "reply")) {
      setResetKey((keys) => ({ ...keys, [intent]: keys[intent] + 1 }));
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end gap-4">
        <form onSubmit={send} className="flex items-end gap-3">
          <input type="hidden" name="id" value={jobOrderId} />
          <input type="hidden" name="intent" value="status" />
          <Field id="status" label="Status" className="w-48">
            {(props) => (
              <Select {...props} name="status" defaultValue={status}>
                {LEAD_STATUSES.map((value) => (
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

        <form onSubmit={send} className="flex items-end gap-3">
          <input type="hidden" name="id" value={jobOrderId} />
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

        <form onSubmit={send}>
          <input type="hidden" name="id" value={jobOrderId} />
          <input type="hidden" name="intent" value="regeneratePdf" />
          <Button type="submit" variant="secondary" size="sm" disabled={pending}>
            Regenerate PDF
          </Button>
        </form>

        <form onSubmit={send}>
          <input type="hidden" name="id" value={jobOrderId} />
          <input type="hidden" name="intent" value="spam" />
          <Button type="submit" variant="ghost" size="sm" disabled={pending}>
            Mark as spam
          </Button>
        </form>
      </div>

      <form key={`note-${resetKey.note}`} onSubmit={send} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={jobOrderId} />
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

      <form key={`reply-${resetKey.reply}`} onSubmit={send} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={jobOrderId} />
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
