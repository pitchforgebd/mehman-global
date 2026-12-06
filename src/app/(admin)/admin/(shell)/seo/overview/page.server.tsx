import type { Metadata } from "next";
import NextLink from "next/link";

import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, StatCard } from "@/components/admin/Shell";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import { requireScreen } from "@/server/auth/guards";
import { getSeoOverview, type SeoIssue } from "@/server/seo/overview";

export const instant = false;

export const metadata: Metadata = { title: "SEO overview" };

/**
 * `/admin/seo/overview` — docs/08 section B2, docs/14 Phase 9b-2 Stage 2.
 *
 * Read-only: every number here is computed fresh by `getSeoOverview` on
 * this request, not stored anywhere, the same reasoning the audit log's own
 * filters already use (see that module's comment). Gated on `seo:manage`
 * alone, same single-tier shape as every other `/admin/seo/*` screen.
 */
export default async function SeoOverviewPage() {
  await requireScreen("seo:manage");

  const overview = await getSeoOverview();

  const columns: Column<SeoIssue>[] = [
    {
      id: "title",
      header: "Page / post",
      cell: (row) => (
        <div className="flex flex-col py-1">
          <span className="text-sm font-medium text-ink">{row.title}</span>
          <span className="text-xs text-ink-3">{row.path}</span>
        </div>
      ),
    },
    {
      id: "issue",
      header: "Issue",
      cell: (row) => row.issue,
    },
    {
      id: "severity",
      header: "Severity",
      width: "7rem",
      cell: (row) => (
        <span
          className={cx(
            "inline-flex items-center gap-1.5 text-sm font-medium",
            row.severity === "error" ? "text-danger" : "text-warning",
          )}
        >
          <Icon name="warning" size="sm" decorative />
          {row.severity === "error" ? "Error" : "Warning"}
        </span>
      ),
    },
    {
      id: "fix",
      header: "",
      width: "6rem",
      align: "end",
      cell: (row) => (
        <NextLink href={row.fixHref} className="text-sm font-medium text-brand hover:underline">
          Fix
        </NextLink>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="SEO overview"
        description="A health score and every finding that feeds it — duplicate titles and descriptions, missing SEO entries, and pages nothing links to."
      />

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Health score"
          value={`${overview.healthScore}%`}
          hint="Published pages + posts with a meta title and description"
          tone={overview.healthScore < 80 ? "attention" : "neutral"}
        />
        <StatCard
          label="Complete"
          value={`${overview.completeCount} / ${overview.publishedCount}`}
          hint="Published pages + posts with both fields set"
        />
        <StatCard
          label="Open issues"
          value={overview.issues.length}
          hint="Duplicates, missing entries and orphan pages"
          tone={overview.issues.length > 0 ? "attention" : "neutral"}
        />
      </div>

      <DataTable
        columns={columns}
        rows={overview.issues}
        rowKey={(row) => row.id}
        caption="SEO issues"
        empty={{
          title: "No issues found",
          description:
            "Every published page and post has a complete, unique meta title and description, and every page is reachable.",
        }}
      />
    </>
  );
}
