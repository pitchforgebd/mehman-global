import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { mediaProblem, nextPosition, sameMembers } from "@/server/services/managed-shared";

/**
 * The Company documents screen's writes — licences, certificates and letters
 * shown on the public documents pages. Not the HR spreadsheets (`documents.ts`),
 * which are never public.
 */

export type CompanyDocumentInput = {
  readonly groupName: string;
  readonly title: string;
  readonly issuer: string | null;
  readonly number: string | null;
  readonly year: string | null;
  readonly note: string | null;
  readonly pdfMediaId: string | null;
  readonly isVisible: boolean;
  readonly pages: readonly { readonly mediaId: string; readonly alt: string }[];
};

async function problemWith(input: CompanyDocumentInput): Promise<string | null> {
  const pages = await mediaProblem(
    input.pages.map((page) => page.mediaId),
    ["IMAGE"],
    "page",
  );
  if (pages) return pages;
  if (input.pdfMediaId) return await mediaProblem([input.pdfMediaId], ["DOCUMENT"], "PDF");
  return null;
}

function fieldsOf(input: CompanyDocumentInput) {
  return {
    groupName: input.groupName,
    title: input.title,
    issuer: input.issuer,
    number: input.number,
    year: input.year,
    note: input.note,
    pdfMediaId: input.pdfMediaId,
    isVisible: input.isVisible,
  };
}

export async function createCompanyDocument(
  input: CompanyDocumentInput,
): Promise<Result<{ id: string }>> {
  const problem = await problemWith(input);
  if (problem) return fail(problem);

  const count = nextPosition(await db.companyDocument.aggregate({ _max: { sortOrder: true } }));
  const row = await db.companyDocument.create({
    data: {
      ...fieldsOf(input),
      sortOrder: count,
      pages: {
        create: input.pages.map((page, index) => ({
          mediaId: page.mediaId,
          alt: page.alt,
          sortOrder: index,
        })),
      },
    },
    select: { id: true },
  });
  await publishContent(["managed"]);
  return ok(row);
}

/** The page list is replaced as a whole: the form always holds the complete set. */
export async function updateCompanyDocument(
  id: string,
  input: CompanyDocumentInput,
): Promise<Result<{ id: string }>> {
  const exists = await db.companyDocument.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return fail("That document no longer exists.");
  const problem = await problemWith(input);
  if (problem) return fail(problem);

  await db.$transaction([
    db.companyDocumentPage.deleteMany({ where: { documentId: id } }),
    db.companyDocument.update({
      where: { id },
      data: {
        ...fieldsOf(input),
        pages: {
          create: input.pages.map((page, index) => ({
            mediaId: page.mediaId,
            alt: page.alt,
            sortOrder: index,
          })),
        },
      },
    }),
  ]);
  await publishContent(["managed"]);
  return ok({ id });
}

export async function deleteCompanyDocument(
  id: string,
): Promise<Result<{ id: string; title: string }>> {
  const row = await db.companyDocument.findUnique({ where: { id }, select: { title: true } });
  if (!row) return fail("That document no longer exists.");
  await db.companyDocument.delete({ where: { id } });
  await publishContent(["managed"]);
  return ok({ id, title: row.title });
}

export async function reorderCompanyDocuments(
  ids: readonly string[],
): Promise<Result<{ count: number }>> {
  const existing = await db.companyDocument.findMany({ select: { id: true } });
  if (
    !sameMembers(
      ids,
      existing.map((row) => row.id),
    )
  ) {
    return fail("The list changed while you were editing it. Reload and try again.");
  }
  await db.$transaction(
    ids.map((id, index) =>
      db.companyDocument.update({ where: { id }, data: { sortOrder: index } }),
    ),
  );
  await publishContent(["managed"]);
  return ok({ count: ids.length });
}
