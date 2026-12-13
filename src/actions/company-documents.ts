"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  createCompanyDocument,
  deleteCompanyDocument,
  reorderCompanyDocuments,
  updateCompanyDocument,
  type CompanyDocumentInput,
} from "@/server/services/company-documents";

/** The Company documents screen's actions. Every one is `company_documents:manage`. */
const id = z.string().trim().min(1).max(30);

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => (value ? value : null));

const fields = {
  groupName: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(120),
  issuer: optional(80),
  number: optional(40),
  year: optional(8),
  note: optional(160),
  pdfMediaId: id.nullable(),
  isVisible: z.boolean(),
  pages: z
    .array(z.strictObject({ mediaId: id, alt: z.string().trim().min(1).max(200) }))
    .min(1, "Add at least one page scan")
    .max(12),
};

function inputOf(input: z.output<z.ZodObject<typeof fields>>): CompanyDocumentInput {
  return {
    groupName: input.groupName,
    title: input.title,
    issuer: input.issuer,
    number: input.number,
    year: input.year,
    note: input.note,
    pdfMediaId: input.pdfMediaId,
    isVisible: input.isVisible,
    pages: input.pages,
  };
}

const createSchema = z.strictObject(fields);
const createAction_ = createAction<typeof createSchema, { id: string }>({
  access: "company_documents:manage",
  schema: createSchema,
  audit: ({ data, input }) => ({
    action: "company_document.create",
    entityType: "company_document",
    entityId: data.id,
    summary: input.title,
  }),
  handler: async ({ input }) => await createCompanyDocument(inputOf(input)),
});
export async function addCompanyDocument(input: unknown): Promise<Result<{ id: string }>> {
  return await createAction_(input);
}

const updateSchema = z.strictObject({ id, ...fields });
const updateAction = createAction<typeof updateSchema, { id: string }>({
  access: "company_documents:manage",
  schema: updateSchema,
  audit: ({ input }) => ({
    action: "company_document.update",
    entityType: "company_document",
    entityId: input.id,
    summary: input.title,
  }),
  handler: async ({ input }) => await updateCompanyDocument(input.id, inputOf(input)),
});
export async function saveCompanyDocument(input: unknown): Promise<Result<{ id: string }>> {
  return await updateAction(input);
}

const idSchema = z.strictObject({ id });
const deleteAction = createAction<typeof idSchema, { id: string; title: string }>({
  access: "company_documents:manage",
  schema: idSchema,
  audit: ({ data }) => ({
    action: "company_document.delete",
    entityType: "company_document",
    entityId: data.id,
    summary: data.title,
  }),
  handler: async ({ input }) => await deleteCompanyDocument(input.id),
});
export async function removeCompanyDocument(
  input: unknown,
): Promise<Result<{ id: string; title: string }>> {
  return await deleteAction(input);
}

const reorderSchema = z.strictObject({ ids: z.array(id).max(500) });
const reorderAction = createAction<typeof reorderSchema, { count: number }>({
  access: "company_documents:manage",
  schema: reorderSchema,
  audit: () => ({ action: "company_document.reorder", entityType: "company_document" }),
  handler: async ({ input }) => await reorderCompanyDocuments(input.ids),
});
export async function saveCompanyDocumentOrder(input: unknown): Promise<Result<{ count: number }>> {
  return await reorderAction(input);
}
