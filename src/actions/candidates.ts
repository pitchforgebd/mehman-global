"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { CANDIDATE_STATUSES, CANDIDATE_STATUS_LABEL } from "@/lib/candidate-status";
import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  addCandidateNote,
  assignCandidate,
  markCandidateSpam,
  rateCandidate,
  replyToCandidate,
  updateCandidateStatus,
  type UpdatedCandidate,
} from "@/server/services/candidates";
import type { FormState } from "@/actions/auth";

/**
 * The Candidates lead-admin actions — docs/10 section 6, Phase 8b.
 *
 * Same shape as `src/actions/users.ts`: every mutation through `createAction`
 * (auth → permission → zod → handler → audit, in that order), and one
 * dispatcher, `candidateFormAction`, so the detail page's several small
 * forms can share one `useActionState` the way `UserRowActions` does.
 */
export type { FormState } from "@/actions/auth";

const id = z.string().trim().min(1).max(30);

/* ── status ─────────────────────────────────────────────────────────────── */

const updateStatusSchema = z.strictObject({ id, status: z.enum(CANDIDATE_STATUSES) });

const updateCandidateStatusAction = createAction<typeof updateStatusSchema, UpdatedCandidate>({
  access: "leads.candidate:manage",
  schema: updateStatusSchema,
  audit: ({ data }) => ({
    action: "candidate.status_change",
    entityType: "candidate",
    entityId: data.id,
    summary: `New status: ${data.status}`,
  }),
  handler: async ({ input }) => await updateCandidateStatus(input),
});

/* ── assign ─────────────────────────────────────────────────────────────── */

const assignSchema = z.strictObject({ id, userId: z.string().trim().max(30).nullable() });

const assignCandidateAction = createAction<typeof assignSchema, { id: string }>({
  access: "leads.candidate:manage",
  schema: assignSchema,
  audit: ({ input, data }) => ({
    action: "candidate.assigned",
    entityType: "candidate",
    entityId: data.id,
    summary: input.userId ? `Assigned to ${input.userId}` : "Unassigned",
  }),
  handler: async ({ input }) => await assignCandidate(input),
});

/* ── note ───────────────────────────────────────────────────────────────── */

const noteSchema = z.strictObject({ id, body: z.string().trim().min(1).max(2000) });

const addCandidateNoteAction = createAction<typeof noteSchema, { id: string }>({
  access: "leads.candidate:manage",
  schema: noteSchema,
  audit: ({ data }) => ({
    action: "candidate.note",
    entityType: "candidate",
    entityId: data.id,
  }),
  handler: async ({ input, user }) =>
    await addCandidateNote({ id: input.id, userId: user!.id, body: input.body }),
});

/* ── reply ──────────────────────────────────────────────────────────────── */

const replySchema = z.strictObject({ id, body: z.string().trim().min(1).max(4000) });

const replyToCandidateAction = createAction<typeof replySchema, { id: string }>({
  access: "leads.candidate:manage",
  schema: replySchema,
  audit: ({ data }) => ({
    action: "candidate.reply",
    entityType: "candidate",
    entityId: data.id,
  }),
  handler: async ({ input, user }) =>
    await replyToCandidate({
      id: input.id,
      userId: user!.id,
      repliedBy: user!.name,
      body: input.body,
    }),
});

/* ── rate ───────────────────────────────────────────────────────────────── */

const rateSchema = z.strictObject({ id, rating: z.coerce.number().int().min(1).max(5) });

const rateCandidateAction = createAction<typeof rateSchema, { id: string }>({
  access: "leads.candidate:manage",
  schema: rateSchema,
  audit: ({ data, input }) => ({
    action: "candidate.rate",
    entityType: "candidate",
    entityId: data.id,
    summary: `Rated ${input.rating}/5`,
  }),
  handler: async ({ input, user }) =>
    await rateCandidate({ id: input.id, userId: user!.id, rating: input.rating }),
});

/* ── spam ───────────────────────────────────────────────────────────────── */

const spamSchema = z.strictObject({ id });

const markCandidateSpamAction = createAction<typeof spamSchema, { id: string }>({
  access: "leads.candidate:manage",
  schema: spamSchema,
  audit: ({ data }) => ({
    action: "candidate.spam",
    entityType: "candidate",
    entityId: data.id,
  }),
  handler: async ({ input }) => await markCandidateSpam(input),
});

/* ── the detail page's one dispatcher, same shape as `userRowFormAction` ── */

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function stateFrom(result: Result<unknown>, notice?: string): FormState {
  if (result.ok) {
    // The page that sent this shows what changed: the status, the note, the log.
    refresh();
    return notice ? { notice } : null;
  }
  return {
    error: result.error,
    ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
  };
}

export async function candidateFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const candidateId = text(form, "id");
  const intent = text(form, "intent");

  switch (intent) {
    case "status": {
      const result = await updateCandidateStatusAction({
        id: candidateId,
        status: text(form, "status"),
      });
      return stateFrom(
        result,
        result.ok ? `Status changed to ${CANDIDATE_STATUS_LABEL[result.data.status]}.` : undefined,
      );
    }
    case "assign": {
      const assignee = text(form, "userId");
      const result = await assignCandidateAction({ id: candidateId, userId: assignee || null });
      return stateFrom(result, result.ok ? "Assignee updated." : undefined);
    }
    case "note": {
      const result = await addCandidateNoteAction({ id: candidateId, body: text(form, "body") });
      return stateFrom(result, result.ok ? "Note added." : undefined);
    }
    case "reply": {
      const result = await replyToCandidateAction({ id: candidateId, body: text(form, "body") });
      return stateFrom(result, result.ok ? "Reply sent." : undefined);
    }
    case "rate": {
      const result = await rateCandidateAction({ id: candidateId, rating: text(form, "rating") });
      return stateFrom(result, result.ok ? "Rating saved." : undefined);
    }
    case "spam": {
      const result = await markCandidateSpamAction({ id: candidateId });
      return stateFrom(result, result.ok ? "Marked as spam." : undefined);
    }
    default:
      return { error: "That is not something this screen can do." };
  }
}
