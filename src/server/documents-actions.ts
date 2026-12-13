import "server-only";

import { z } from "zod";

import { SHEET_LIMITS, sheetsSchema } from "@/lib/sheets";
import { createAction } from "@/server/actions/create-action";
import { createDocument, saveDocument } from "@/server/services/documents";

/**
 * The create and save actions for office spreadsheets.
 *
 * These are plain `createAction`s (auth, permission, strict zod, audit, error
 * mapping all as for every other write) but they are called from route
 * handlers, not as Server Actions: a sheet is megabytes, and Next's Server
 * Action body limit is 1 MB and cannot be raised without changing how every
 * other action in the admin is read (D-157).
 */
const id = z.string().trim().min(1).max(30);

const createSchema = z.strictObject({
  title: z.string().trim().min(1, "Give the document a title.").max(160),
  docDate: z.iso.date("Choose the document's date."),
  sourceFormat: z.enum(["CSV", "XLSX"]),
  originalName: z.string().trim().min(1).max(191),
  sheets: sheetsSchema,
});

export const createSheetDocument = createAction<typeof createSchema, { id: string }>({
  access: "documents:manage",
  schema: createSchema,
  audit: ({ data, input }) => ({
    action: "document.create",
    entityType: "document",
    entityId: data.id,
    summary: input.title,
    meta: { format: input.sourceFormat, sheets: input.sheets.length },
  }),
  handler: async ({ input, user }) => {
    if (!user) throw new Error("documents:manage always has a user");
    return await createDocument(input, user.id);
  },
});

const saveSchema = z.strictObject({
  id,
  version: z.number().int().min(1),
  sheets: sheetsSchema,
});

export const saveSheetDocument = createAction<typeof saveSchema, { version: number }>({
  access: "documents:manage",
  schema: saveSchema,
  audit: ({ input, data }) => ({
    action: "document.update",
    entityType: "document",
    entityId: input.id,
    summary: "Edited sheet contents",
    meta: { version: data.version },
  }),
  handler: async ({ input, user }) => {
    if (!user) throw new Error("documents:manage always has a user");
    return await saveDocument(input.id, input.version, input.sheets, user.id);
  },
});

/** The most a request may carry before it is parsed, in bytes. */
export const MAX_REQUEST_BYTES = SHEET_LIMITS.maxJsonBytes + 64 * 1024;
