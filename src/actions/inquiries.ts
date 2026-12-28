"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import type { FormState } from "@/actions/auth";
import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  addInquiryNote,
  assignInquiry,
  markInquirySpam,
  replyToInquiry,
  updateInquiryStatus,
  type UpdatedInquiry,
} from "@/server/services/inquiries";

export type { FormState } from "@/actions/auth";

const LEAD_STATUSES = ["NEW", "IN_PROGRESS", "QUOTED", "WON", "LOST", "SPAM", "CLOSED"] as const;
const idSchema = z.strictObject({ id: z.string().trim().min(1).max(30) });

const updateStatusSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  status: z.enum(LEAD_STATUSES),
});

const updateStatusAction = createAction<typeof updateStatusSchema, UpdatedInquiry>({
  access: "leads.inquiry:manage",
  schema: updateStatusSchema,
  audit: ({ input }) => ({
    action: "inquiry.status_change",
    entityType: "inquiry",
    entityId: input.id,
    summary: input.status,
  }),
  handler: async ({ input }) => await updateInquiryStatus(input),
});

const assignSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  userId: z.string().trim().max(30).nullable(),
});

const assignAction = createAction<typeof assignSchema, { id: string }>({
  access: "leads.inquiry:manage",
  schema: assignSchema,
  audit: ({ input }) => ({
    action: "inquiry.assign",
    entityType: "inquiry",
    entityId: input.id,
    summary: input.userId ?? "Unassigned",
  }),
  handler: async ({ input }) => await assignInquiry(input),
});

const noteSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  body: z.string().trim().min(1).max(2000),
});

const noteAction = createAction<typeof noteSchema, { id: string }>({
  access: "leads.inquiry:manage",
  schema: noteSchema,
  audit: ({ input }) => ({
    action: "inquiry.note",
    entityType: "inquiry",
    entityId: input.id,
  }),
  handler: async ({ input, user }) =>
    await addInquiryNote({ id: input.id, userId: user?.id ?? null, body: input.body }),
});

const replySchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  body: z.string().trim().min(1).max(4000),
});

const replyAction = createAction<typeof replySchema, { id: string }>({
  access: "leads.inquiry:manage",
  schema: replySchema,
  audit: ({ input }) => ({
    action: "inquiry.reply",
    entityType: "inquiry",
    entityId: input.id,
  }),
  handler: async ({ input, user }) =>
    await replyToInquiry({
      id: input.id,
      userId: user?.id ?? null,
      repliedBy: user?.name ?? "Mehman Global Services",
      body: input.body,
    }),
});

const spamAction = createAction<typeof idSchema, { id: string }>({
  access: "leads.inquiry:manage",
  schema: idSchema,
  audit: ({ input }) => ({
    action: "inquiry.mark_spam",
    entityType: "inquiry",
    entityId: input.id,
  }),
  handler: async ({ input }) => await markInquirySpam(input),
});

export async function updateInquiryStatusAction(input: unknown): Promise<Result<UpdatedInquiry>> {
  return await updateStatusAction(input);
}

export async function assignInquiryAction(input: unknown): Promise<Result<{ id: string }>> {
  return await assignAction(input);
}

export async function addInquiryNoteAction(input: unknown): Promise<Result<{ id: string }>> {
  return await noteAction(input);
}

export async function replyToInquiryAction(input: unknown): Promise<Result<{ id: string }>> {
  return await replyAction(input);
}

export async function markInquirySpamAction(input: unknown): Promise<Result<{ id: string }>> {
  return await spamAction(input);
}

/* ── one dispatching FormState action, for the detail page's client bits ── */

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function stateFrom(result: Result<unknown>, notice?: string): FormState {
  if (!result.ok) {
    return {
      error: result.error,
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }
  // The page that sent this shows what changed: the status, the note, the log.
  refresh();
  return notice ? { notice } : null;
}

export async function inquiryFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  const id = text(form, "id");
  const intent = text(form, "intent");

  switch (intent) {
    case "status": {
      const result = await updateInquiryStatusAction({ id, status: text(form, "status") });
      return stateFrom(result, result.ok ? "Status updated." : undefined);
    }
    case "assign": {
      const userId = text(form, "userId");
      const result = await assignInquiryAction({ id, userId: userId === "" ? null : userId });
      return stateFrom(result, result.ok ? "Assignee updated." : undefined);
    }
    case "note": {
      const result = await addInquiryNoteAction({ id, body: text(form, "body") });
      return stateFrom(result, result.ok ? "Note added." : undefined);
    }
    case "reply": {
      const result = await replyToInquiryAction({ id, body: text(form, "body") });
      return stateFrom(result, result.ok ? "Reply sent." : undefined);
    }
    case "spam": {
      const result = await markInquirySpamAction({ id });
      return stateFrom(result, result.ok ? "Marked as spam." : undefined);
    }
    default:
      return { error: "Unknown action." };
  }
}
