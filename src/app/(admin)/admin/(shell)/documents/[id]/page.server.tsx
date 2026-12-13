import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocumentEditor } from "@/components/admin/documents/DocumentEditor";
import { PageHeader, relativeFrom } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { getDocument } from "@/server/repositories/documents";

export const instant = false;

export const metadata: Metadata = { title: "Document" };

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireScreen("documents:view");
  const { id } = await params;
  const document = await getDocument(id);
  if (!document) notFound();

  return (
    <>
      <PageHeader title={document.title} />
      <DocumentEditor
        meta={{
          id: document.id,
          title: document.title,
          dayLabel: dayFormat.format(new Date(`${document.docDate}T00:00:00Z`)),
          format: document.sourceFormat,
          originalName: document.originalName,
          createdBy: document.createdByName,
          updatedBy: document.updatedByName,
          updatedLabel: relativeFrom(document.updatedAt),
        }}
        initialSheets={document.sheets}
        initialVersion={document.version}
        canEdit={can(user, "documents:manage")}
        canDelete={can(user, "documents:delete")}
      />
    </>
  );
}
