import type { Metadata } from "next";

import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime } from "@/components/admin/Shell";
import { NotFoundRowActions } from "@/components/admin/seo/NotFoundRowActions";
import { ButtonLink } from "@/components/ui/Button";
import { requireScreen } from "@/server/auth/guards";
import { isBotNoise, listNotFoundLogs, type NotFoundLogRow } from "@/server/repositories/not-found";

export const instant = false;

export const metadata: Metadata = { title: "404 monitor" };

type Search = { readonly showBots?: string; readonly showResolved?: string };

/**
 * `/admin/seo/not-found` — docs/08 section B5, docs/14 Phase 9b-1.
 *
 * Every 404 `proxy.ts` sees is logged (`recordNotFound`); this screen is
 * purely a read-and-triage layer on top. Bot-noise rows are hidden by
 * default, not excluded from counting — `?showBots=1` reveals them.
 */
export default async function NotFoundMonitorPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  await requireScreen("redirects:manage");
  const params = await searchParams;
  const showBots = params.showBots === "1";
  const showResolved = params.showResolved === "1";

  const rows = await listNotFoundLogs({ hideBots: !showBots, includeResolved: showResolved });

  const columns: Column<NotFoundLogRow>[] = [
    {
      id: "path",
      header: "Path",
      cell: (row) => (
        <div className="flex flex-col py-1">
          <code className="text-sm text-ink">{row.path}</code>
          {isBotNoise(row.path) ? (
            <span className="text-xs text-ink-3">likely bot noise</span>
          ) : null}
        </div>
      ),
    },
    {
      id: "referrer",
      header: "Referrer",
      secondary: true,
      cell: (row) => row.referrer ?? <span className="text-ink-3">none</span>,
    },
    {
      id: "hits",
      header: "Hits",
      width: "6rem",
      align: "end",
      cell: (row) => row.hits.toLocaleString("en-GB"),
    },
    {
      id: "lastSeenAt",
      header: "Last seen",
      width: "9rem",
      cell: (row) => <RelativeTime value={row.lastSeenAt} className="text-ink-2" />,
    },
    {
      id: "actions",
      header: "",
      width: "18rem",
      align: "end",
      cell: (row) => <NotFoundRowActions path={row.path} />,
    },
  ];

  function toggleHref(key: keyof Search, value: boolean): string {
    const search = new URLSearchParams();
    if (key === "showBots" ? value : showBots) search.set("showBots", "1");
    if (key === "showResolved" ? value : showResolved) search.set("showResolved", "1");
    const text = search.toString();
    return text ? `/admin/seo/not-found?${text}` : "/admin/seo/not-found";
  }

  return (
    <>
      <PageHeader
        title="404 monitor"
        description="Paths visitors hit that nothing answers. Resolve one once you've looked at it, or turn it straight into a redirect."
        actions={
          <div className="flex items-center gap-3">
            <ButtonLink href={toggleHref("showBots", !showBots)} variant="secondary" size="sm">
              {showBots ? "Hide bot noise" : "Show bot noise"}
            </ButtonLink>
            <ButtonLink
              href={toggleHref("showResolved", !showResolved)}
              variant="secondary"
              size="sm"
            >
              {showResolved ? "Hide resolved" : "Show resolved"}
            </ButtonLink>
          </div>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.path}
        caption="404s, by last seen"
        empty={{
          title: "Nothing to show",
          description: "No unresolved 404s match these filters.",
        }}
      />
    </>
  );
}
