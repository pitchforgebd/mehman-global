import { cx } from "@/lib/cx";

/**
 * Deployment figures as a ledger page — the third hero slide's bright element.
 *
 * A ranked list with thin bars rather than a second chart: the route map on
 * slide one is already the page's one chart, and two charts of the same weight
 * would compete. The bars are proportional to the counts, so the shape carries
 * real information.
 *
 * Every figure here is a placeholder until the client confirms their records,
 * and the caption says so.
 */
const ROWS = [
  { code: "RUH", country: "Saudi Arabia", count: 4820 },
  { code: "DOH", country: "Qatar", count: 2640 },
  { code: "DXB", country: "United Arab Emirates", count: 2180 },
  { code: "KWI", country: "Kuwait", count: 1310 },
  { code: "MCT", country: "Oman", count: 870 },
  { code: "KUL", country: "Malaysia", count: 580 },
] as const;

const TOTAL = ROWS.reduce((sum, row) => sum + row.count, 0);
const MAX = Math.max(...ROWS.map((row) => row.count));

export function DeploymentLedger({ className }: { className?: string | undefined }) {
  return (
    <figure
      className={cx("rounded-lg border border-paper/15 bg-paper/5 p-5 sm:p-6", className)}
      aria-label={`Deployments by destination, ${TOTAL.toLocaleString("en-US")} in total`}
    >
      <div className="flex items-baseline justify-between gap-4 border-b border-paper/15 pb-4">
        <span className="text-label text-paper/70">Deployments by destination</span>
        <span className="tabular text-lg font-medium text-paper">
          {TOTAL.toLocaleString("en-US")}
        </span>
      </div>

      <ul className="mt-4 flex flex-col gap-3.5">
        {ROWS.map((row) => (
          <li key={row.code} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="flex items-baseline gap-2 text-sm text-paper">
                <span className="text-code text-paper/70">{row.code}</span>
                {row.country}
              </span>
              <span className="tabular text-sm text-paper/80">
                {row.count.toLocaleString("en-US")}
              </span>
            </div>
            {/* One accent across the set: the bars describe one series, so they
                share a colour rather than each getting its own. */}
            <div className="h-1 w-full rounded-full bg-paper/10">
              <div
                className="h-1 rounded-full bg-brand-bright"
                style={{ width: `${Math.round((row.count / MAX) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>

      <figcaption className="mt-5 text-xs text-paper/70">
        Placeholder figures, pending the client&rsquo;s own deployment records.
      </figcaption>
    </figure>
  );
}
