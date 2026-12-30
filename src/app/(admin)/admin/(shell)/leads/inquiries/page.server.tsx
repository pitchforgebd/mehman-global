import type { Metadata } from "next";
import NextLink from "next/link";

import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { Field, Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { can } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import { listInquiries, type InquiryRow } from "@/server/repositories/inquiries";
import type { InquiryType, LeadStatus } from "@/generated/prisma/client";

export const instant = false;

export const metadata: Metadata = { title: "Inquiries" };

/**
 * Every inquiry — contact, consultation and the quick job-demand popup
 * (docs/10 section 6, Phase 8b). Same shape as `posts/page.server.tsx` and
 * the Candidates list: filters as a plain GET form, paging as links, no
 * client JavaScript at all.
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
const TYPES: readonly InquiryType[] = ["CONTACT", "CONSULTATION", "QUICK_JOB_DEMAND"];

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

function typeLabel(type: InquiryType): string {
  switch (type) {
    case "CONTACT":
      return "Contact";
    case "CONSULTATION":
      return "Consultation";
    case "QUICK_JOB_DEMAND":
      return "Quick job demand";
  }
}

type Search = {
  page?: string;
  q?: string;
  status?: string;
  type?: string;
};

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const actor = await requireScreen("leads.inquiry:view");
  const params = await searchParams;

  const canExport = can(actor, "leads:export");
  const page = Number.parseInt(params.page ?? "1", 10);
  const status = STATUSES.find((candidate) => candidate === params.status);
  const type = TYPES.find((candidate) => candidate === params.type);
  const q = params.q?.trim();

  const result = await listInquiries({
    page: Number.isNaN(page) ? 1 : page,
    perPage: PER_PAGE,
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(type ? { type } : {}),
  });

  const columns: Column<InquiryRow>[] = [
    {
      id: "name",
      header: "Name",
      cell: (row) => (
        <NextLink
          href={`/admin/leads/inquiries/${row.id}`}
          className="font-medium text-ink hover:text-brand"
        >
          {row.name}
        </NextLink>
      ),
    },
    {
      id: "type",
      header: "Type",
      secondary: true,
      cell: (row) => <span className="text-ink-2">{typeLabel(row.type)}</span>,
    },
    {
      id: "company",
      header: "Company",
      secondary: true,
      cell: (row) => <span className="text-ink-2">{row.company ?? "—"}</span>,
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
    return text ? `/admin/leads/inquiries?${text}` : "/admin/leads/inquiries";
  };

  const exportHref = (() => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/api/leads/inquiries/export?${text}` : "/api/leads/inquiries/export";
  })();

  return (
    <>
      <PageHeader
        title="Inquiries"
        description={`${result.total.toLocaleString("en-GB")} ${result.total === 1 ? "inquiry" : "inquiries"}.`}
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
              placeholder="Name, email, company"
              defaultValue={q ?? ""}
            />
          )}
        </Field>

        <Field id="type" label="Type" className="w-48">
          {(props) => (
            <Select {...props} name="type" defaultValue={params.type ?? ""}>
              <option value="">Any type</option>
              {TYPES.map((value) => (
                <option key={value} value={value}>
                  {typeLabel(value)}
                </option>
              ))}
            </Select>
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
        <ButtonLink href="/admin/leads/inquiries" variant="ghost" size="sm">
          Clear
        </ButtonLink>
      </form>

      <DataTable
        columns={columns}
        rows={result.rows}
        rowKey={(row) => row.id}
        caption="Inquiries, most recently submitted first"
        empty={{
          title: "No inquiry matches that",
          description: "Clear the filters to see every inquiry.",
          action: (
            <ButtonLink href="/admin/leads/inquiries" variant="secondary">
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
