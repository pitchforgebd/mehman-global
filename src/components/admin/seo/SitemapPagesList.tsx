"use client";

import { useState, useTransition } from "react";

import { toggleSitemapInclusionAction } from "@/actions/settings-crawl";
import { AuthNotice } from "@/components/admin/AuthSheet";
import { Checkbox } from "@/components/ui/Field";

export type SitemapPageRow = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly includeInSitemap: boolean;
};

/**
 * The sitemap preview + exclude-toggle list — docs/08 section B6.
 *
 * Pages only (Risk R7, docs/14 Phase 9b-1 plan): `Post`/`PostCategory` have
 * no `includeInSitemap` column today, and adding one is a migration nobody
 * has asked for by name. Posts and categories stay always-included here.
 */
export function SitemapPagesList({ pages }: { pages: readonly SitemapPageRow[] }) {
  const [rows, setRows] = useState(pages);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle(pageId: string, next: boolean) {
    setError(null);
    setRows((current) =>
      current.map((row) => (row.id === pageId ? { ...row, includeInSitemap: next } : row)),
    );
    startTransition(async () => {
      const result = await toggleSitemapInclusionAction({ pageId, includeInSitemap: next });
      if (!result.ok) {
        setError(result.error);
        setRows((current) =>
          current.map((row) => (row.id === pageId ? { ...row, includeInSitemap: !next } : row)),
        );
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
      <ul className="divide-y divide-rule rounded-sm border border-rule">
        {rows.map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-4 px-4 py-3">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-ink">{row.title}</span>
              <span className="text-xs text-ink-3">{row.slug === "" ? "/" : `/${row.slug}`}</span>
            </div>
            <Checkbox
              id={`sitemap-${row.id}`}
              checked={row.includeInSitemap}
              disabled={pending}
              onChange={(event) => toggle(row.id, event.target.checked)}
              label="In sitemap"
            />
          </li>
        ))}
        {rows.length === 0 ? (
          <li className="px-4 py-6 text-sm text-ink-3">No published pages yet.</li>
        ) : null}
      </ul>
    </div>
  );
}
