"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import type { FormState } from "@/actions/auth";
import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  addJobOrderNote,
  assignJobOrder,
  markJobOrderSpam,
  regenerateJobOrderPdf,
  replyToJobOrder,
  updateJobOrderStatus,
  type UpdatedJobOrder,
} from "@/server/services/job-orders";

export type { FormState } from "@/actions/auth";

const LEAD_STATUSES = ["NEW", "IN_PROGRESS", "QUOTED", "WON", "LOST", "SPAM", "CLOSED"] as const;
const idSchema = z.strictObject({ id: z.string().trim().min(1).max(30) });

const updateStatusSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  status: z.enum(LEAD_STATUSES),
});

const updateStatusAction = createAction<typeof updateStatusSchema, UpdatedJobOrder>({
  access: "leads.job_order:manage",
  schema: updateStatusSchema,
  audit: ({ input }) => ({
    action: "job_order.status_change",
    entityType: "job_order",
    entityId: input.id,
    summary: input.status,
  }),
  handler: async ({ input }) => await updateJobOrderStatus(input),
});

const assignSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  userId: z.string().trim().max(30).nullable(),
});

const assignAction = createAction<typeof assignSchema, { id: string }>({
  access: "leads.job_order:manage",
  schema: assignSchema,
  audit: ({ input }) => ({
    action: "job_order.assign",
    entityType: "job_order",
    entityId: input.id,
    summary: input.userId ?? "Unassigned",
  }),
  handler: async ({ input }) => await assignJobOrder(input),
});

const noteSchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  body: z.string().trim().min(1).max(2000),
});

const noteAction = createAction<typeof noteSchema, { id: string }>({
  access: "leads.job_order:manage",
  schema: noteSchema,
  audit: ({ input }) => ({
    action: "job_order.note",
    entityType: "job_order",
    entityId: input.id,
  }),
  handler: async ({ input, user }) =>
    await addJobOrderNote({ id: input.id, userId: user?.id ?? null, body: input.body }),
});

const replySchema = z.strictObject({
  id: z.string().trim().min(1).max(30),
  body: z.string().trim().min(1).max(4000),
});

const replyAction = createAction<typeof replySchema, { id: string }>({
  access: "leads.job_order:manage",
  schema: replySchema,
  audit: ({ input }) => ({
    action: "job_order.reply",
    entityType: "job_order",
    entityId: input.id,
  }),
  handler: async ({ input, user }) =>
    await replyToJobOrder({
      id: input.id,
      userId: user?.id ?? null,
      repliedBy: user?.name ?? "Mehman Global Services",
      body: input.body,
    }),
});

const spamAction = createAction<typeof idSchema, { id: string }>({
  access: "leads.job_order:manage",
  schema: idSchema,
  audit: ({ input }) => ({
    action: "job_order.mark_spam",
    entityType: "job_order",
    entityId: input.id,
  }),
  handler: async ({ input }) => await markJobOrderSpam(input),
});

const regenerateAction = createAction<typeof idSchema, { id: string }>({
  access: "leads.job_order:manage",
  schema: idSchema,
  audit: ({ input }) => ({
    action: "job_order.regenerate_pdf",
    entityType: "job_order",
    entityId: input.id,
  }),
  handler: async ({ input }) => await regenerateJobOrderPdf(input),
});

export async function updateJobOrderStatusAction(input: unknown): Promise<Result<UpdatedJobOrder>> {
  return await updateStatusAction(input);
}

export async function assignJobOrderAction(input: unknown): Promise<Result<{ id: string }>> {
  return await assignAction(input);
}

export async function addJobOrderNoteAction(input: unknown): Promise<Result<{ id: string }>> {
  return await noteAction(input);
}

export async function replyToJobOrderAction(input: unknown): Promise<Result<{ id: string }>> {
  return await replyAction(input);
}

export async function markJobOrderSpamAction(input: unknown): Promise<Result<{ id: string }>> {
  return await spamAction(input);
}

export async function regenerateJobOrderPdfAction(input: unknown): Promise<Result<{ id: string }>> {
  return await regenerateAction(input);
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

export async function jobOrderFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  const id = text(form, "id");
  const intent = text(form, "intent");

  switch (intent) {
    case "status": {
      const result = await updateJobOrderStatusAction({ id, status: text(form, "status") });
      return stateFrom(result, result.ok ? "Status updated." : undefined);
    }
    case "assign": {
      const userId = text(form, "userId");
      const result = await assignJobOrderAction({ id, userId: userId === "" ? null : userId });
      return stateFrom(result, result.ok ? "Assignee updated." : undefined);
    }
    case "note": {
      const result = await addJobOrderNoteAction({ id, body: text(form, "body") });
      return stateFrom(result, result.ok ? "Note added." : undefined);
    }
    case "reply": {
      const result = await replyToJobOrderAction({ id, body: text(form, "body") });
      return stateFrom(result, result.ok ? "Reply sent." : undefined);
    }
    case "spam": {
      const result = await markJobOrderSpamAction({ id });
      return stateFrom(result, result.ok ? "Marked as spam." : undefined);
    }
    case "regeneratePdf": {
      const result = await regenerateJobOrderPdfAction({ id });
      return stateFrom(result, result.ok ? "PDF regenerated." : undefined);
    }
    default:
      return { error: "Unknown action." };
  }
}
