import type { Metadata } from "next";
import NextLink from "next/link";

import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { Field, Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { CANDIDATE_STATUSES, CANDIDATE_STATUS_LABEL } from "@/lib/candidate-status";
import { can } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import {
  listCandidateChoices,
  listCandidates,
  type CandidateRow,
} from "@/server/repositories/candidates";
import type { CandidateStatus } from "@/generated/prisma/client";

export const instant = false;

export const metadata: Metadata = { title: "Candidates" };

/**
 * Every candidate application — docs/10 section 6, Phase 8b. Same shape as
 * `posts/page.server.tsx`: filters as a plain GET form, paging as links, no
 * client JavaScript at all.
 */
const PER_PAGE = 25;

function statusTone(status: CandidateStatus): "neutral" | "success" | "warning" | "danger" {
  switch (status) {
    case "SELECTED":
    case "DEPLOYED":
      return "success";
    case "SHORTLISTED":
    case "INTERVIEW":
      return "warning";
    case "REJECTED":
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
  position?: string;
  country?: string;
};

export default async function CandidatesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const actor = await requireScreen("leads.candidate:view");
  const params = await searchParams;

  const canExport = can(actor, "leads:export");
  const page = Number.parseInt(params.page ?? "1", 10);
  const status = CANDIDATE_STATUSES.find((candidate) => candidate === params.status);
  const q = params.q?.trim();
  const position = params.position?.trim();
  const country = params.country?.trim();

  const [choices, result] = await Promise.all([
    listCandidateChoices(),
    listCandidates({
      page: Number.isNaN(page) ? 1 : page,
      perPage: PER_PAGE,
      ...(q ? { q } : {}),
      ...(status ? { status } : {}),
      ...(position ? { position } : {}),
      ...(country ? { country } : {}),
    }),
  ]);

  const columns: Column<CandidateRow>[] = [
    {
      id: "fullName",
      header: "Name",
      cell: (row) => (
        <NextLink
          href={`/admin/leads/candidates/${row.id}`}
          className="font-medium text-ink hover:text-brand"
        >
          {row.fullName}
        </NextLink>
      ),
    },
    {
      id: "position",
      header: "Trade",
      cell: (row) => <span className="text-ink-2">{row.position}</span>,
    },
    {
      id: "country",
      header: "Preferred country",
      secondary: true,
      cell: (row) => <span className="text-ink-2">{row.preferredCountry ?? "—"}</span>,
    },
    {
      id: "assignedTo",
      header: "Assigned to",
      width: "10rem",
      secondary: true,
      cell: (row) => <span className="text-ink-2">{row.assignedTo?.name ?? "—"}</span>,
    },
    {
      id: "rating",
      header: "Rating",
      width: "6rem",
      secondary: true,
      cell: (row) => <span className="text-ink-2">{row.rating ? `${row.rating}/5` : "—"}</span>,
    },
    {
      id: "status",
      header: "Status",
      width: "9rem",
      cell: (row) => (
        <StatusPill tone={statusTone(row.status)}>{CANDIDATE_STATUS_LABEL[row.status]}</StatusPill>
      ),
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
    return text ? `/admin/leads/candidates?${text}` : "/admin/leads/candidates";
  };

  const exportHref = (() => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/api/leads/candidates/export?${text}` : "/api/leads/candidates/export";
  })();

  return (
    <>
      <PageHeader
        title="Candidates"
        description={`${result.total.toLocaleString("en-GB")} ${result.total === 1 ? "application" : "applications"}.`}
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
              placeholder="Name, email, phone"
              defaultValue={q ?? ""}
            />
          )}
        </Field>

        <Field id="position" label="Trade" className="w-56">
          {(props) => (
            <Select {...props} name="position" defaultValue={position ?? ""}>
              <option value="">Any trade</option>
              {choices.trades.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="country" label="Preferred country" className="w-56">
          {(props) => (
            <Select {...props} name="country" defaultValue={country ?? ""}>
              <option value="">Any country</option>
              {choices.countries.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="status" label="Status" className="w-48">
          {(props) => (
            <Select {...props} name="status" defaultValue={params.status ?? ""}>
              <option value="">Any status</option>
              {CANDIDATE_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {CANDIDATE_STATUS_LABEL[value]}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Button type="submit" variant="secondary" size="sm">
          Filter
        </Button>
        <ButtonLink href="/admin/leads/candidates" variant="ghost" size="sm">
          Clear
        </ButtonLink>
      </form>

      <DataTable
        columns={columns}
        rows={result.rows}
        rowKey={(row) => row.id}
        caption="Candidate applications, most recently submitted first"
        empty={{
          title: "No application matches that",
          description: "Clear the filters to see every application.",
          action: (
            <ButtonLink href="/admin/leads/candidates" variant="secondary">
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
