import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import type { IconName } from "@/icons/registry";

/**
 * The small pieces every admin screen is built from — docs/06 section 4.
 *
 * One file rather than five, for the same reason the three password forms
 * share one: they are a dozen lines each, they change together, and five files
 * would be five places to keep in step. These are internal admin components,
 * not the public one-per-file kind docs/15 section 3 is about.
 */

/**
 * The title block at the top of a screen.
 *
 * `h1` here and nowhere else on an admin page, so every screen has exactly one
 * and a screen reader's heading list is the list of screens.
 */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-h2 text-ink">{title}</h1>
        {description ? <p className="measure text-sm text-ink-2">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-3">{actions}</div> : null}
    </header>
  );
}

/**
 * What a list shows when it has nothing.
 *
 * Always with a next action, per docs/06 section 4: an empty table that only
 * says "no results" leaves the reader to work out whether they filtered it
 * away or never had any.
 */
export function EmptyState({
  title,
  description,
  icon = "info",
  action,
}: {
  title: string;
  description: string;
  icon?: IconName;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-rule bg-paper px-6 py-12 text-center">
      <Icon name={icon} size="md" decorative className="text-ink-3" />
      <p className="text-base font-medium text-ink">{title}</p>
      <p className="measure text-sm text-ink-2">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/**
 * One number, with what it is and what it means.
 *
 * No sparkline and no icon: docs/06 section 4 calls those decoration, and a
 * figure nobody can act on is worse than no card. `hint` is where the action
 * goes — "3 drafts" is a number, "3 drafts waiting to be published" is a job.
 */
export function StatCard({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: number | string;
  hint?: string;
  /** `attention` for a count that means somebody has to do something;
      `brand` for the one lead figure worth the admin's single accent colour
      (unslop: one accent, used rarely — not every card). */
  tone?: "neutral" | "attention" | "brand";
}) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-rule bg-paper p-4 shadow-(--shadow-card)">
      <span className="text-label text-ink-3">{label}</span>
      <span
        className={cx(
          "text-h2 tabular-nums",
          tone === "attention" && value !== 0
            ? "text-warning"
            : tone === "brand"
              ? "text-brand-deep"
              : "text-ink",
        )}
      >
        {value}
      </span>
      {hint ? <span className="text-sm text-ink-2">{hint}</span> : null}
    </div>
  );
}

/**
 * A timestamp, written plainly with the exact value on hover.
 *
 * Computed on the server, which is correct here and would not be on the public
 * site: every admin page is rendered per request, so "2 hours ago" is as fresh
 * as the page it sits on. No client component, no interval, no hydration.
 *
 * docs/06 section 4 asks for the site timezone from settings. There is no
 * settings screen to set one until Phase 9, so this renders UTC and says so in
 * the tooltip rather than silently using the server's zone.
 */
export function RelativeTime({ value, className }: { value: Date; className?: string }) {
  return (
    <time
      dateTime={value.toISOString()}
      title={`${value.toISOString().replace("T", " ").slice(0, 19)} UTC`}
      className={cx("whitespace-nowrap", className)}
    >
      {relativeFrom(value)}
    </time>
  );
}

/**
 * "4 minutes ago" without pulling in a formatting library.
 *
 * `date-fns` was installed for this and then removed. It is one call —
 * `formatDistanceToNow` — but it says "about 2 hours", which is vaguer than
 * the figure deserves, and this is the only place in the admin that needs it.
 * Fifteen lines against a dependency is not a close call.
 */
export function relativeFrom(value: Date, now: Date = new Date()): string {
  const seconds = Math.round((now.getTime() - value.getTime()) / 1000);
  if (seconds < 0) return "just now";
  if (seconds < 60) return "just now";

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;

  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"} ago`;

  // Past a month the figure stops being useful and the date starts being.
  return value.toISOString().slice(0, 10);
}

/**
 * The admin-wide "search engines are discouraged" notice — docs/08 B6,
 * Phase 9b-2. `crawl.discourageIndexing` (built in 9b-1) already forces
 * `Disallow: /` and `noindex` on every public page; this is the admin-side
 * half that was missed then — a reminder that stays visible until the
 * switch is turned off, so it is never discovered by accident after launch.
 */
export function DiscourageIndexingBanner() {
  return (
    <p
      role="status"
      className="border-b border-danger/30 bg-danger/10 px-4 py-2 text-sm text-danger sm:px-6"
    >
      Search engines are being discouraged site-wide. Turn this off in SEO → Robots &amp; Sitemap
      before launch.
    </p>
  );
}

/**
 * A status word, in the one colour that means it.
 *
 * Each tint is mixed into solid paper rather than laid over it as an alpha, so
 * the pill measures the same whether it sits in a white table or straight on
 * the admin's deeper page backdrop. As `bg-success/10` it dropped to 4.23:1 on
 * the backdrop, under the 4.5:1 text floor.
 */
export function StatusPill({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: "neutral" | "success" | "warning" | "danger";
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-xs px-2 py-0.5 text-label whitespace-nowrap",
        tone === "success" &&
          "bg-[color-mix(in_srgb,var(--color-success)_10%,var(--color-paper))] text-success",
        tone === "warning" &&
          "bg-[color-mix(in_srgb,var(--color-warning)_10%,var(--color-paper))] text-warning",
        tone === "danger" &&
          "bg-[color-mix(in_srgb,var(--color-danger)_10%,var(--color-paper))] text-danger",
        tone === "neutral" && "border border-rule bg-paper text-ink-2",
      )}
    >
      {children}
    </span>
  );
}
