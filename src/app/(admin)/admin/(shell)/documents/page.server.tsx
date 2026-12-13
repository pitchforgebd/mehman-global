import type { Metadata } from "next";
import Link from "next/link";

import { AddDocumentButton } from "@/components/admin/documents/AddDocumentButton";
import { DataTable } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime } from "@/components/admin/Shell";
import { requireScreen } from "@/server/auth/guards";
import { can } from "@/server/rbac/roles";
import { listDocuments } from "@/server/repositories/documents";

export const instant = false;

export const metadata: Metadata = { title: "Documents" };

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default async function DocumentsPage() {
  const user = await requireScreen("documents:view");
  const documents = await listDocuments();
  const canManage = can(user, "documents:manage");

  return (
    <>
      <PageHeader
        title="Documents"
        description="Office spreadsheets (CSV or XLSX), kept here and nowhere on the public site. Anyone with access sees the same file and the same marks."
        actions={canManage ? <AddDocumentButton /> : undefined}
      />
      <DataTable
        caption="Documents, newest date first"
        rows={documents}
        rowKey={(row) => row.id}
        empty={{
          title: "No documents yet",
          description: canManage
            ? "Use Add document above: give it a title and a date, then choose a CSV or XLSX file."
            : "Nothing has been added yet.",
        }}
        columns={[
          {
            id: "title",
            header: "Title",
            cell: (row) => (
              <Link
                href={`/admin/documents/${row.id}`}
                className="font-medium text-ink underline-offset-4 hover:underline"
              >
                {row.title}
              </Link>
            ),
          },
          {
            id: "date",
            header: "Date",
            cell: (row) => dayFormat.format(new Date(`${row.docDate}T00:00:00Z`)),
          },
          { id: "format", header: "Type", secondary: true, cell: (row) => row.sourceFormat },
          {
            id: "size",
            header: "Sheets / rows",
            align: "end",
            secondary: true,
            cell: (row) => `${row.sheetCount} / ${row.rowCount.toLocaleString("en")}`,
          },
          {
            id: "edited",
            header: "Last edited",
            secondary: true,
            cell: (row) => (
              <span className="text-ink-2">
                <RelativeTime value={row.updatedAt} />
                {row.updatedByName ? `, ${row.updatedByName}` : ""}
              </span>
            ),
          },
        ]}
      />
    </>
  );
}
