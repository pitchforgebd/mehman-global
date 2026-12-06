import type { Metadata } from "next";

import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { ImportRedirectsForm } from "@/components/admin/seo/ImportRedirectsForm";
import { NewRedirectForm } from "@/components/admin/seo/NewRedirectForm";
import { RedirectRowActions } from "@/components/admin/seo/RedirectRowActions";
import { ButtonLink } from "@/components/ui/Button";
import { requireScreen } from "@/server/auth/guards";
import { listRedirectsWithChainInfo, type RedirectListRow } from "@/server/seo/redirects";

export const instant = false;

export const metadata: Metadata = { title: "Redirects" };

/**
 * `/admin/seo/redirects` — docs/08 section B5, docs/14 Phase 9b-1.
 *
 * Gated on `redirects:manage` alone, to open and to save: the single-tier
 * permission the "SEO Manager" role already seeds.
 */
export default async function RedirectsPage() {
  await requireScreen("redirects:manage");

  const rows = await listRedirectsWithChainInfo();

  const columns: Column<RedirectListRow>[] = [
    {
      id: "fromPath",
      header: "From",
      cell: (row) => <code className="text-sm text-ink">{row.fromPath}</code>,
    },
    {
      id: "toPath",
      header: "To",
      cell: (row) =>
        row.statusCode === 410 ? (
          <span className="text-ink-3">—</span>
        ) : (
          <div className="flex flex-col py-1">
            <code className="text-sm text-ink">{row.toPath}</code>
            {row.chainWarning ? (
              <span className="text-xs text-warning">{row.chainWarning}</span>
            ) : null}
          </div>
        ),
    },
    {
      id: "statusCode",
      header: "Type",
      width: "6rem",
      cell: (row) => row.statusCode,
    },
    {
      id: "isActive",
      header: "Status",
      width: "7rem",
      cell: (row) =>
        row.isActive ? (
          <StatusPill tone="success">Active</StatusPill>
        ) : (
          <StatusPill tone="warning">Disabled</StatusPill>
        ),
    },
    {
      id: "hits",
      header: "Hits",
      width: "6rem",
      align: "end",
      secondary: true,
      cell: (row) => row.hits.toLocaleString("en-GB"),
    },
    {
      id: "lastHitAt",
      header: "Last hit",
      width: "9rem",
      secondary: true,
      cell: (row) =>
        row.lastHitAt ? (
          <RelativeTime value={row.lastHitAt} className="text-ink-2" />
        ) : (
          <span className="text-ink-3">never</span>
        ),
    },
    {
      id: "actions",
      header: "",
      width: "6rem",
      align: "end",
      cell: (row) => <RedirectRowActions redirect={row} />,
    },
  ];

  return (
    <>
      <PageHeader
        title="Redirects"
        description="Old addresses that forward somewhere new, or answer 410 Gone."
        actions={
          <div className="flex items-center gap-3">
            <ButtonLink href="/api/seo/redirects/export" variant="secondary" icon="download">
              Export CSV
            </ButtonLink>
            <ImportRedirectsForm />
            <NewRedirectForm />
          </div>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        caption="Redirects, by source address"
        empty={{
          title: "No redirects yet",
          description:
            "Create one when a page's address changes, or when an old URL should answer 410 Gone instead of 404.",
        }}
      />
    </>
  );
}
