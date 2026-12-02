import type { Metadata } from "next";
import NextLink from "next/link";

import { PageRowActions } from "@/components/admin/pages/PageRowActions";
import { NewPageForm } from "@/components/admin/pages/NewPageForm";
import { ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { Field, Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { isProtectedPage } from "@/lib/protected-pages";
import { can } from "@/server/rbac/roles";
import { requireScreen } from "@/server/auth/guards";
import { listPages, searchPages, type PageRow } from "@/server/repositories/pages";
import type { PageStatus, PageTemplate } from "@/generated/prisma/client";

export const instant = false;

export const metadata: Metadata = { title: "Pages" };

/**
 * Every page on the site, in one list — docs/06 section 1.
 *
 * Filters are a plain GET form and paging is links, the same convention as
 * the users list and the audit log: the URL carries the state, and none of
 * it needs JavaScript. The services manager (a filtered view of the same
 * list, for `isServicePage` rows) is Phase 7a's integration step and is not
 * here yet — this screen is every page, system pages included, because
 * "cannot be deleted" (docs/06 section 1) still means they have to be found
 * to be edited.
 */
const PER_PAGE = 25;
const STATUSES: readonly PageStatus[] = ["DRAFT", "PUBLISHED"];
const TEMPLATES: readonly PageTemplate[] = ["HOME", "STANDARD", "SERVICE", "FORM", "LEGAL"];

type Search = {
  page?: string;
  q?: string;
  status?: string;
  template?: string;
};

export default async function PagesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const actor = await requireScreen("pages:view");
  const params = await searchParams;

  const canCreate = can(actor, "pages:create");
  const canDelete = can(actor, "pages:delete");
  const page = Number.parseInt(params.page ?? "1", 10);
  const status = STATUSES.find((candidate) => candidate === params.status);
  const template = TEMPLATES.find((candidate) => candidate === params.template);
  const q = params.q?.trim();

  const [result, parentOptions] = await Promise.all([
    listPages({
      page: Number.isNaN(page) ? 1 : page,
      perPage: PER_PAGE,
      ...(q ? { q } : {}),
      ...(status ? { status } : {}),
      ...(template ? { template } : {}),
    }),
    canCreate ? searchPages(undefined, 200) : Promise.resolve([]),
  ]);

  const columns: Column<PageRow>[] = [
    {
      id: "title",
      header: "Title",
      cell: (row) => (
        <NextLink href={`/admin/pages/${row.id}`} className="font-medium text-ink hover:text-brand">
          {row.title}
        </NextLink>
      ),
    },
    {
      id: "slug",
      header: "Address",
      cell: (row) => <span className="text-ink-2">/{row.slug}</span>,
    },
    {
      id: "template",
      header: "Template",
      width: "8rem",
      secondary: true,
      cell: (row) => <span className="text-ink-2">{row.template}</span>,
    },
    {
      id: "status",
      header: "Status",
      width: "10rem",
      cell: (row) =>
        row.status === "PUBLISHED" ? (
          row.hasUnpublishedChanges ? (
            <StatusPill tone="warning">Changed since publish</StatusPill>
          ) : (
            <StatusPill tone="success">Published</StatusPill>
          )
        ) : (
          <StatusPill tone="neutral">Draft</StatusPill>
        ),
    },
    {
      id: "updatedAt",
      header: "Updated",
      width: "10rem",
      secondary: true,
      cell: (row) => <RelativeTime value={row.updatedAt} className="text-ink-2" />,
    },
  ];

  if (canCreate || canDelete) {
    columns.push({
      id: "actions",
      header: "",
      width: "3rem",
      align: "end",
      cell: (row) => (
        <PageRowActions
          id={row.id}
          title={row.title}
          canDelete={canDelete && !isProtectedPage(row.slug)}
        />
      ),
    });
  }

  const query = (next: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, ...next })) {
      if (value) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/admin/pages?${text}` : "/admin/pages";
  };

  return (
    <>
      <PageHeader
        title="Pages"
        description={`${result.total.toLocaleString("en-GB")} ${result.total === 1 ? "page" : "pages"}.`}
        {...(canCreate ? { actions: <NewPageForm parentOptions={parentOptions} /> } : {})}
      />

      <form method="get" className="mb-6 flex flex-wrap items-end gap-4">
        <Field id="q" label="Search" className="w-60">
          {(props) => (
            <Input
              {...props}
              name="q"
              type="search"
              placeholder="Title or address"
              defaultValue={params.q ?? ""}
            />
          )}
        </Field>

        <Field id="status" label="Status" className="w-40">
          {(props) => (
            <Select {...props} name="status" defaultValue={params.status ?? ""}>
              <option value="">Any status</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </Select>
          )}
        </Field>

        <Field id="template" label="Template" className="w-40">
          {(props) => (
            <Select {...props} name="template" defaultValue={params.template ?? ""}>
              <option value="">Any template</option>
              {TEMPLATES.map((candidate) => (
                <option key={candidate} value={candidate}>
                  {candidate}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <ButtonLink href="/admin/pages" variant="ghost" size="sm">
          Clear
        </ButtonLink>
      </form>

      <DataTable
        columns={columns}
        rows={result.rows}
        rowKey={(row) => row.id}
        caption="Pages, by address"
        empty={{
          title: "No page matches that",
          description: "Clear the filters, or create a new page.",
          action: (
            <ButtonLink href="/admin/pages" variant="secondary">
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
