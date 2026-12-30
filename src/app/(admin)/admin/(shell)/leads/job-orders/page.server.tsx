import type { Metadata } from "next";
import NextLink from "next/link";

import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { Field, Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { can } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import { listJobOrders, type JobOrderRow } from "@/server/repositories/job-orders";
import type { LeadStatus } from "@/generated/prisma/client";

export const instant = false;

export const metadata: Metadata = { title: "Job Orders" };

/**
 * Every job order — docs/10 section 6, Phase 8b. Same shape as the
 * Inquiries and Candidates lists: filters as a plain GET form, paging as
 * links, no client JavaScript at all.
 */
const PER_PAGE = 25;
const STATUSES: readonly LeadStatus[] = [
  "NEW",
  "IN_PROGRESS",
  "QUOTED",
  "WON",
  "LOST",
  "SPAM",
  "CLOSED",
];

function statusTone(status: LeadStatus): "neutral" | "success" | "warning" | "danger" {
  switch (status) {
    case "WON":
      return "success";
    case "QUOTED":
    case "IN_PROGRESS":
      return "warning";
    case "LOST":
    case "SPAM":
      return "danger";
    default:
      return "neutral";
  }
}

type Search = {
  page?: string;
  q?: string;
  status?: string;
  country?: string;
};

export default async function JobOrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const actor = await requireScreen("leads.job_order:view");
  const params = await searchParams;

  const canExport = can(actor, "leads:export");
  const page = Number.parseInt(params.page ?? "1", 10);
  const status = STATUSES.find((candidate) => candidate === params.status);
  const q = params.q?.trim();
  const country = params.country?.trim();

  const result = await listJobOrders({
    page: Number.isNaN(page) ? 1 : page,
    perPage: PER_PAGE,
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(country ? { country } : {}),
  });

  const columns: Column<JobOrderRow>[] = [
    {
      id: "referenceNo",
      header: "Reference",
      cell: (row) => (
        <NextLink
          href={`/admin/leads/job-orders/${row.id}`}
          className="font-medium text-ink hover:text-brand"
        >
          {row.referenceNo}
        </NextLink>
      ),
    },
    {
      id: "companyName",
      header: "Company",
      cell: (row) => <span className="text-ink-2">{row.companyName}</span>,
    },
    {
      id: "country",
      header: "Country",
      secondary: true,
      cell: (row) => <span className="text-ink-2">{row.country}</span>,
    },
    {
      id: "totalQuantity",
      header: "Headcount",
      width: "7rem",
      align: "end",
      cell: (row) => <span className="text-ink-2">{row.totalQuantity}</span>,
    },
    {
      id: "assignedTo",
      header: "Assigned to",
      width: "10rem",
      secondary: true,
      cell: (row) => <span className="text-ink-2">{row.assignedTo?.name ?? "—"}</span>,
    },
    {
      id: "status",
      header: "Status",
      width: "9rem",
      cell: (row) => <StatusPill tone={statusTone(row.status)}>{row.status}</StatusPill>,
    },
    {
      id: "createdAt",
      header: "Submitted",
      width: "10rem",
      secondary: true,
      cell: (row) => <RelativeTime value={row.createdAt} className="text-ink-2" />,
    },
  ];

  const query = (next: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, ...next })) {
      if (value) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/admin/leads/job-orders?${text}` : "/admin/leads/job-orders";
  };

  const exportHref = (() => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/api/leads/job-orders/export?${text}` : "/api/leads/job-orders/export";
  })();

  return (
    <>
      <PageHeader
        title="Job Orders"
        description={`${result.total.toLocaleString("en-GB")} ${result.total === 1 ? "job order" : "job orders"}.`}
        actions={
          canExport ? (
            <ButtonLink href={exportHref} prefetch={false} variant="secondary" size="sm">
              Export CSV
            </ButtonLink>
          ) : null
        }
      />

      <form method="get" className="mb-6 flex flex-wrap items-end gap-4">
        <Field id="q" label="Search" className="w-60">
          {(props) => (
            <Input
              {...props}
              name="q"
              type="search"
              placeholder="Company, contact, reference"
              defaultValue={q ?? ""}
            />
          )}
        </Field>

        <Field id="country" label="Country" className="w-40">
          {(props) => (
            <Input
              {...props}
              name="country"
              placeholder="Saudi Arabia"
              defaultValue={country ?? ""}
            />
          )}
        </Field>

        <Field id="status" label="Status" className="w-48">
          {(props) => (
            <Select {...props} name="status" defaultValue={params.status ?? ""}>
              <option value="">Any status</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Button type="submit" variant="secondary" size="sm">
          Filter
        </Button>
        <ButtonLink href="/admin/leads/job-orders" variant="ghost" size="sm">
          Clear
        </ButtonLink>
      </form>

      <DataTable
        columns={columns}
        rows={result.rows}
        rowKey={(row) => row.id}
        caption="Job orders, most recently submitted first"
        empty={{
          title: "No job order matches that",
          description: "Clear the filters to see every job order.",
          action: (
            <ButtonLink href="/admin/leads/job-orders" variant="secondary">
              Clear filters
            </ButtonLink>
          ),
        }}
      />

      {result.totalPages > 1 ? (
        <div className="mt-6">
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            hrefFor={(next) => query({ page: String(next) })}
          />
        </div>
      ) : null}
    </>
  );
}
