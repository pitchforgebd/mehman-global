"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  createRedirect,
  deleteRedirect,
  exportRedirectsCsv,
  importRedirectsCsv,
  updateRedirect,
  type DeletedRedirect,
  type ImportSummary,
  type RedirectStatusCode,
  type SavedRedirect,
} from "@/server/seo/redirects";
import type { FormState } from "@/actions/auth";

/**
 * The redirects manager — Phase 9b-1 Stage 2, docs/08 section B5. Gated by
 * `redirects:manage`, the same key the nav item and the screen's own
 * `requireScreen` call use.
 */
export type { FormState } from "@/actions/auth";

const STATUS_CODE = z.union([
  z.literal(301),
  z.literal(302),
  z.literal(307),
  z.literal(308),
  z.literal(410),
]) satisfies z.ZodType<RedirectStatusCode>;

const redirectSchema = z.strictObject({
  fromPath: z.string().trim().min(1).max(191),
  toPath: z.string().trim().min(1).max(255),
  statusCode: STATUS_CODE,
  isActive: z.boolean(),
  note: z.string().trim().max(160).nullable(),
});

const createRedirectAction = createAction<typeof redirectSchema, SavedRedirect>({
  access: "redirects:manage",
  schema: redirectSchema,
  audit: ({ data }) => ({
    action: "redirect.create",
    entityType: "redirect",
    entityId: data.id,
    summary: `${data.fromPath} → ${data.toPath}`,
  }),
  handler: async ({ input }) => await createRedirect(input),
});

export async function newRedirect(input: unknown): Promise<Result<SavedRedirect>> {
  return await createRedirectAction(input);
}

const updateRedirectSchema = redirectSchema.extend({ id: z.string().trim().min(1).max(30) });

const updateRedirectAction = createAction<typeof updateRedirectSchema, SavedRedirect>({
  access: "redirects:manage",
  schema: updateRedirectSchema,
  audit: ({ data }) => ({
    action: "redirect.update",
    entityType: "redirect",
    entityId: data.id,
    summary: `${data.fromPath} → ${data.toPath}`,
  }),
  handler: async ({ input }) => await updateRedirect(input.id, input),
});

export async function saveRedirect(input: unknown): Promise<Result<SavedRedirect>> {
  return await updateRedirectAction(input);
}

const idSchema = z.strictObject({ id: z.string().trim().min(1).max(30) });

const deleteRedirectAction = createAction<typeof idSchema, DeletedRedirect>({
  access: "redirects:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "redirect.delete",
    entityType: "redirect",
    entityId: data.id,
    summary: data.fromPath,
  }),
  handler: async ({ input }) => await deleteRedirect(input.id),
});

export async function removeRedirect(input: unknown): Promise<Result<DeletedRedirect>> {
  return await deleteRedirectAction(input);
}

const importSchema = z.strictObject({ csvText: z.string().min(1).max(500_000) });

const importRedirectsAction = createAction<typeof importSchema, ImportSummary>({
  access: "redirects:manage",
  schema: importSchema,
  audit: ({ data }) => ({
    action: "redirect.import",
    entityType: "redirect",
    summary: `${data.created} created, ${data.updated} updated, ${data.errors.length} skipped`,
  }),
  handler: async ({ input }) => await importRedirectsCsv(input.csvText),
});

export async function importRedirects(input: unknown): Promise<Result<ImportSummary>> {
  return await importRedirectsAction(input);
}

/** The CSV export link's permission check — the download itself is a `GET` route. */
export async function exportRedirects(): Promise<string> {
  return await exportRedirectsCsv();
}

/* ── FormState wrappers for the admin screen ─────────────────────────────── */

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function statusCodeOf(form: FormData): RedirectStatusCode {
  const parsed = Number.parseInt(text(form, "statusCode") || "301", 10);
  return ([301, 302, 307, 308, 410] as const).find((code) => code === parsed) ?? 301;
}

function stateFrom(result: Result<unknown>, notice?: string): FormState {
  if (!result.ok) {
    return {
      error: result.error,
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }
  return notice ? { notice } : null;
}

export async function redirectFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  const id = text(form, "id");
  const payload = {
    fromPath: text(form, "fromPath"),
    toPath: text(form, "toPath"),
    statusCode: statusCodeOf(form),
    isActive: form.get("isActive") === "on",
    note: text(form, "note").trim() || null,
  };
  const result = id ? await saveRedirect({ id, ...payload }) : await newRedirect(payload);
  return stateFrom(result, result.ok ? "Redirect saved." : undefined);
}

export async function deleteRedirectFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await removeRedirect({ id: text(form, "id") });
  return stateFrom(result, result.ok ? `"${result.data.fromPath}" was deleted.` : undefined);
}

export async function importRedirectsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a CSV file first." };
  }

  const csvText = await file.text();
  const result = await importRedirects({ csvText });
  if (!result.ok) return stateFrom(result);

  const { created, updated, errors } = result.data;
  const summary = `Imported: ${created} created, ${updated} updated${errors.length ? `, ${errors.length} skipped` : ""}.`;
  return errors.length > 0
    ? { error: `${summary} ${errors.slice(0, 3).join(" ")}` }
    : { notice: summary };
}
