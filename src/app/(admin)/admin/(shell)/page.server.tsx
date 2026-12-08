import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PageHeader, RelativeTime, StatCard, relativeFrom } from "@/components/admin/Shell";
import { TextLink } from "@/components/ui/Link";
import {
  attentionFrom,
  dashboardScopeFor,
  dashboardSummary,
  type PageFigures,
} from "@/server/repositories/dashboard";
import { can } from "@/server/rbac/roles";
import { recentAudit, type AuditRow } from "@/server/repositories/audit";
import { requireScreen } from "@/server/auth/guards";

/**
 * `instant = false` on the page as well as on the layout (D-101).
 *
 * The layout's copy covers the layout's own data access; it does **not** cover
 * the page's. Without this, `pnpm dev` logged on every load of this route:
 *
 *   Route "…": Next.js encountered uncached data during prerendering or a
 *   navigation. `connection()` accessed outside of <Suspense>
 *
 * Production never showed it, which is the worst place for a difference to
 * live: a console error on every admin page in development is how a real one
 * gets missed.
 */
export const instant = false;

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Dashboard home — docs/06 section 2.
 *
 * Every number on this screen is a `count` taken from the database during this
 * request. There is no mock data, no placeholder figure and no chart.
 *
 * **What docs/06 section 2 asks for and this does not have, stated plainly so
 * nobody has to wonder:** there is no "leads this week" card and no eight-week
 * sparkline. The three lead tables arrive in Phase 8 and nothing stores a
 * history to draw a line from, so both would be invented. There is no failed
 * email count, no SEO score and no 404 figure for the same reason — Phase 9
 * owns the email log and D-095 moved redirects and the 404 monitor there. They
 * are absent rather than zeroed, because a card reading "0 leads" on a site
 * that cannot receive one is a lie told in the right font.
 *
 * **Permission-aware by what it asks for, not by what it hides.** The scope
 * goes into the repository, so a Viewer's request never counts the suspended
 * accounts it is not allowed to know about. Hiding a rendered card would leave
 * the figure in the server's work and one `&&` away from the markup.
 */
export default async function AdminHomePage() {
  const user = await requireScreen("dashboard:view");

  const scope = dashboardScopeFor(user);
  // The activity list is the audit log, so it answers to the audit log's
  // permission. A Viewer holds neither `users:view` nor `audit:view`, which is
  // why their dashboard is genuinely shorter rather than merely emptier.
  const showActivity = can(user, "audit:view");

  const [summary, events] = await Promise.all([
    dashboardSummary(scope),
    showActivity ? recentAudit(10) : null,
  ]);

  const attention = attentionFrom(summary);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Every figure here is counted from the database on this request. What you can see follows your role, ${user.role.name}.`}
        actions={
          <ButtonLink href="/" variant="secondary" size="sm" icon="externalLink" newTab>
            View the site
          </ButtonLink>
        }
      />

      <div className="flex flex-col gap-10">
        {/* Absent rather than empty, per docs/06 section 2. A "nothing needs
            attention" panel is furniture on every good day, and the reader
            learns to skip the one place that will eventually matter. */}
        {attention.length > 0 ? (
          <section aria-labelledby="attention">
            <h2 id="attention" className="mb-3 text-label text-ink-3">
              Needs attention
            </h2>
            <ul className="divide-y divide-rule rounded-md border border-rule bg-paper">
              {attention.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-baseline gap-x-2 gap-y-1 px-4 py-3 text-sm"
                >
                  <span className="text-base font-medium text-warning tabular-nums">
                    {item.count}
                  </span>
                  <span className="text-ink-2">{item.label}</span>
                  {item.href ? (
                    <TextLink href={item.href} className="ms-auto text-sm">
                      Open
                    </TextLink>
                  ) : (
                    // Named, not linked: the pages and posts lists are Phase 7,
                    // and a link to a 404 wastes the one click this row gets.
                    <span className="ms-auto text-xs text-ink-3">Phase 7 opens this screen</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="figures">
          <h2 id="figures" className="mb-3 text-label text-ink-3">
            Content and accounts
          </h2>
          {/* A list, because that is what it is: a screen reader hears how many
              figures there are before reading them, and a Viewer hears fewer. */}
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {summary.pages ? (
              <li>
                <StatCard
                  label="Pages published"
                  value={summary.pages.published}
                  tone="brand"
                  hint={pagesHint(summary.pages)}
                />
              </li>
            ) : null}

            {summary.posts ? (
              <li>
                <StatCard
                  label="Posts published"
                  value={summary.posts.published}
                  hint={withThisWeek(
                    summary.posts.total === summary.posts.published
                      ? "Every post is live."
                      : `${summary.posts.total} in all.`,
                    summary.posts.addedThisWeek,
                  )}
                />
              </li>
            ) : null}

            {summary.media ? (
              <li>
                <StatCard
                  label="Media files"
                  value={summary.media.total}
                  hint={withThisWeek(
                    summary.media.total === 0 ? "Nothing uploaded yet." : "Images, SVGs, PDFs.",
                    summary.media.addedThisWeek,
                  )}
                />
              </li>
            ) : null}

            {summary.media ? (
              <li>
                {/* Zero reads as finished, which is the whole point of the
                    hint: an empty figure with no sentence under it looks like a
                    count that failed to load. */}
                <StatCard
                  label="Images without alt text"
                  value={summary.media.imagesWithoutAlt}
                  tone="attention"
                  hint={
                    summary.media.imagesWithoutAlt === 0
                      ? "Every image is described. Nothing to do."
                      : "Alt text is required on every image (docs/08)."
                  }
                />
              </li>
            ) : null}

            {summary.users ? (
              <li>
                <StatCard
                  label="Active accounts"
                  value={summary.users.active}
                  hint={withThisWeek(
                    summary.users.suspended === 0
                      ? "None suspended."
                      : `${summary.users.suspended} suspended.`,
                    summary.users.addedThisWeek,
                  )}
                />
              </li>
            ) : null}
          </ul>
        </section>

        {events ? (
          <section aria-labelledby="activity">
            <div className="mb-3 flex items-baseline justify-between gap-4">
              <h2 id="activity" className="text-label text-ink-3">
                Recent activity
              </h2>
              <TextLink href="/admin/audit-log" className="text-sm">
                The whole log
              </TextLink>
            </div>
            <DataTable
              columns={ACTIVITY_COLUMNS}
              rows={events}
              rowKey={(row) => row.id}
              caption="The ten most recent audit events"
              empty={{
                title: "Nothing has happened yet",
                description:
                  "The log records sign-ins, content changes and user changes. Your own sign-in will be the first row.",
              }}
            />
          </section>
        ) : null}

        <section aria-labelledby="actions">
          <h2 id="actions" className="mb-3 text-label text-ink-3">
            Quick actions
          </h2>
          {/* docs/06 section 2 asks for New post, Edit home page, View site and
              Export leads. Three of the four need screens that do not exist
              before Phases 7 and 8, so this offers what is actually here and
              grows with the admin rather than listing dead links now. */}
          <div className="flex flex-wrap gap-3">
            {scope.media ? (
              <ButtonLink href="/admin/media" variant="secondary" size="sm" icon="media">
                Media library
              </ButtonLink>
            ) : null}
            {scope.users ? (
              <ButtonLink href="/admin/users" variant="secondary" size="sm" icon="users">
                Users
              </ButtonLink>
            ) : null}
            <ButtonLink href="/admin/profile" variant="secondary" size="sm" icon="corporate">
              Your profile
            </ButtonLink>
          </div>
        </section>
      </div>
    </>
  );
}

/** "14 in all · last published 3 days ago", or the honest version of it. */
function pagesHint(pages: PageFigures): string {
  const total = `${pages.total} in all`;
  const last = pages.lastPublishedAt
    ? `last published ${relativeFrom(pages.lastPublishedAt)}`
    : "none published yet";
  return withThisWeek(`${total} · ${last}.`, pages.addedThisWeek);
}

/** Appends a real "+N this week" clause when there is one to report — the
    depth docs/06 section 4 says belongs in `hint`'s sentence, not in a
    sparkline the same section already bans. Silent at zero: "+0 this week"
    reads as a problem, not as a fact worth a sentence. */
function withThisWeek(hint: string, addedThisWeek: number): string {
  if (addedThisWeek <= 0) return hint;
  const clause = addedThisWeek === 1 ? "1 new this week" : `${addedThisWeek} new this week`;
  return `${hint} ${clause}.`;
}

/**
 * Four columns, not the audit log's five.
 *
 * The entity column is the one a reader of the full log needs and a reader of a
 * dashboard does not, and dropping it keeps this table inside the width a
 * sidebar leaves at 1280px without a horizontal scroll.
 */
const ACTIVITY_COLUMNS: Column<AuditRow>[] = [
  {
    id: "createdAt",
    header: "When",
    width: "9rem",
    cell: (row) => <RelativeTime value={row.createdAt} className="text-ink-2" />,
  },
  {
    id: "actor",
    header: "Who",
    width: "12rem",
    cell: (row) => row.actor?.name ?? <span className="text-ink-3">System</span>,
  },
  {
    id: "action",
    header: "Action",
    width: "14rem",
    cell: (row) => <span className="font-mono text-xs text-ink-2">{row.action}</span>,
  },
  {
    id: "summary",
    header: "Detail",
    secondary: true,
    cell: (row) => row.summary ?? <span className="text-ink-3">—</span>,
  },
];
