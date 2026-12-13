"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { deleteDocument } from "@/server/services/documents";

/**
 * Deleting an office spreadsheet. Small enough to be a Server Action, unlike
 * create and save (see `src/server/documents-actions.ts`).
 *
 * `documents:delete` is its own permission, so a role can be allowed to add and
 * mark sheets without being able to remove one.
 */
const schema = z.strictObject({ id: z.string().trim().min(1).max(30) });

const action = createAction<typeof schema, { title: string }>({
  access: "documents:delete",
  schema,
  audit: ({ input, data }) => ({
    action: "document.delete",
    entityType: "document",
    entityId: input.id,
    summary: data.title,
  }),
  handler: async ({ input }) => await deleteDocument(input.id),
});

export async function removeDocument(input: unknown): Promise<Result<{ title: string }>> {
  return await action(input);
}
