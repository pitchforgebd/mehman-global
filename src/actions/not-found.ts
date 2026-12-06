"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { deleteNotFoundLog, markResolved, type ResolvedNotFoundLog } from "@/server/seo/not-found";
import type { FormState } from "@/actions/auth";

/** The 404 monitor — Phase 9b-1 Stage 2, docs/08 section B5. */
export type { FormState } from "@/actions/auth";

const pathSchema = z.strictObject({ path: z.string().trim().min(1).max(191) });

const markResolvedAction = createAction<typeof pathSchema, ResolvedNotFoundLog>({
  access: "redirects:manage",
  schema: pathSchema,
  audit: ({ data }) => ({
    action: "not_found.resolve",
    entityType: "not_found_log",
    entityId: data.path,
  }),
  handler: async ({ input }) => await markResolved(input.path),
});

export async function resolveNotFoundLog(input: unknown): Promise<Result<ResolvedNotFoundLog>> {
  return await markResolvedAction(input);
}

const deleteNotFoundAction = createAction<typeof pathSchema, ResolvedNotFoundLog>({
  access: "redirects:manage",
  schema: pathSchema,
  audit: ({ data }) => ({
    action: "not_found.delete",
    entityType: "not_found_log",
    entityId: data.path,
  }),
  handler: async ({ input }) => await deleteNotFoundLog(input.path),
});

export async function removeNotFoundLog(input: unknown): Promise<Result<ResolvedNotFoundLog>> {
  return await deleteNotFoundAction(input);
}

/* ── FormState wrappers ──────────────────────────────────────────────────── */

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function stateFrom(result: Result<unknown>, notice?: string): FormState {
  if (!result.ok) return { error: result.error };
  return notice ? { notice } : null;
}

export async function resolveNotFoundFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await resolveNotFoundLog({ path: text(form, "path") });
  return stateFrom(result, result.ok ? "Marked as resolved." : undefined);
}

export async function deleteNotFoundFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await removeNotFoundLog({ path: text(form, "path") });
  return stateFrom(result, result.ok ? "Removed." : undefined);
}
