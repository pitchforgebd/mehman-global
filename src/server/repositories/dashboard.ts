import "server-only";

import { can, type Actor } from "@/server/rbac/roles";
import { db } from "@/server/db";

/**
 * The dashboard's figures — docs/06 section 2.
 *
 * Shaped after `audit.ts`: one read model for one screen, explicit row types
 * that are not Prisma models, and no `"use cache"` anywhere, because this is
 * session-dependent and docs/15 section 2 is explicit that session-dependent
 * data is never cached.
 *
 * **One function taking a scope, rather than four counters the page calls as
 * it pleases.** The obvious alternative is `pageFigures()`, `userFigures()`
 * and friends exported for the page to pick from — and a page that then asks
 * for all four and hides the ones it may not show. The permission gate would
 * live in the JSX, which is where it gets forgotten: the number of suspended
 * accounts is not something a Viewer should learn from a card that somebody
 * left in. Here the page says what the signed-in person may see, and nothing
 * else is queried at all.
 *
 * `null` therefore means "not asked for", and that is why these fields are
 * nullable rather than optional or zero. A zero and an absence must never look
 * alike on a dashboard: "0 drafts" is finished work, and a missing card is a
 * permission the reader does not hold.
 *
 * Counts, not rows. Every figure here is a `count` or a `groupBy` with
 * `_count`, so nothing is pulled into the worker to be measured with
 * `.length`; the media table alone is expected to run to thousands of rows.
 *
 * **There is no leads card and no sparkline, deliberately.** docs/06 section 2
 * asks for both — leads this week, over an eight-week line. There are no lead
 * tables until Phase 8 and nothing anywhere stores an eight-week history, so
 * either would be a drawing of numbers nobody has measured. Said here as well
 * as on the page, so that the next person reading the doc beside the code can
 * see the gap is a decision rather than an oversight.
 */
export type DashboardScope = {
  readonly pages: boolean;
  readonly posts: boolean;
  readonly media: boolean;
  readonly users: boolean;
};

export type PageFigures = {
  readonly total: number;
  readonly drafts: number;
  readonly published: number;
  /** Published pages edited since, so the live page is behind the editor. */
  readonly unpublishedChanges: number;
  readonly lastPublishedAt: Date | null;
  /** Rows whose `createdAt` falls in the last 7 days — real recency, not a
      sparkline (docs/06 section 4 bans the decoration, not the number). */
  readonly addedThisWeek: number;
};

export type PostFigures = {
  readonly total: number;
  readonly drafts: number;
  readonly published: number;
  readonly addedThisWeek: number;
};

export type MediaFigures = {
  readonly total: number;
  /** Images with no alt text, which is an accessibility and SEO failure both. */
  readonly imagesWithoutAlt: number;
  readonly addedThisWeek: number;
};

export type UserFigures = {
  readonly active: number;
  readonly suspended: number;
  readonly addedThisWeek: number;
};

/** Shared by every `addedThisWeek` query below, so "this week" means the same
    7-day window on every card rather than four slightly different ones. */
function sevenDaysAgo(): Date {
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
}

export type DashboardSummary = {
  readonly pages: PageFigures | null;
  readonly posts: PostFigures | null;
  readonly media: MediaFigures | null;
  readonly users: UserFigures | null;
};

/**
 * What this person is allowed to be shown, read from their own permissions.
 *
 * Pure, so it is the one part of this module a test can hold to account
 * without a database — which matters, because it is also the part that decides
 * what a Viewer does not learn.
 */
export function dashboardScopeFor(actor: Actor | null): DashboardScope {
  return {
    pages: can(actor, "pages:view"),
    posts: can(actor, "posts:view"),
    media: can(actor, "media:view"),
    users: can(actor, "users:view"),
  };
}

/**
 * Every figure the screen shows, in one round of queries.
 *
 * The four groups start together, so the six statements behind them are in
 * flight at once rather than awaited in sequence. `DB_CONNECTION_LIMIT` is five
 * or fewer on the shared host (CLAUDE.md), so the pool may serve them in two
 * passes — which is still one round trip's worth of waiting rather than six.
 */
export async function dashboardSummary(scope: DashboardScope): Promise<DashboardSummary> {
  const [pages, posts, media, users] = await Promise.all([
    scope.pages ? pageFigures() : null,
    scope.posts ? postFigures() : null,
    scope.media ? mediaFigures() : null,
    scope.users ? userFigures() : null,
  ]);

  return { pages, posts, media, users };
}

/**
 * `_max: { publishedAt }` on the same `groupBy` that counts the statuses.
 *
 * A separate `aggregate` for the last publish time would be a second query for
 * one timestamp, and the grouped maximum is the same number: the latest
 * `publishedAt` among the published rows is the last time anything went live.
 *
 * `total` is every row, archived ones included, which is why it is not
 * `drafts + published`. An archived page still occupies the list.
 */
async function pageFigures(): Promise<PageFigures> {
  const [byStatus, unpublishedChanges, addedThisWeek] = await Promise.all([
    db.page.groupBy({
      by: ["status"],
      _count: { _all: true },
      _max: { publishedAt: true },
    }),
    // Only published pages: a draft has changes that are not live by
    // definition, and counting those here would double the drafts figure.
    db.page.count({ where: { status: "PUBLISHED", hasUnpublishedChanges: true } }),
    db.page.count({ where: { createdAt: { gte: sevenDaysAgo() } } }),
  ]);

  const published = byStatus.find((row) => row.status === "PUBLISHED");

  return {
    total: byStatus.reduce((sum, row) => sum + row._count._all, 0),
    drafts: byStatus.find((row) => row.status === "DRAFT")?._count._all ?? 0,
    published: published?._count._all ?? 0,
    unpublishedChanges,
    lastPublishedAt: published?._max.publishedAt ?? null,
    addedThisWeek,
  };
}

/** Scheduled posts are counted in the total and are neither draft nor live. */
async function postFigures(): Promise<PostFigures> {
  const [byStatus, addedThisWeek] = await Promise.all([
    db.post.groupBy({ by: ["status"], _count: { _all: true } }),
    db.post.count({ where: { createdAt: { gte: sevenDaysAgo() } } }),
  ]);

  return {
    total: byStatus.reduce((sum, row) => sum + row._count._all, 0),
    drafts: byStatus.find((row) => row.status === "DRAFT")?._count._all ?? 0,
    published: byStatus.find((row) => row.status === "PUBLISHED")?._count._all ?? 0,
    addedThisWeek,
  };
}

/**
 * Only `IMAGE` rows are asked for alt text.
 *
 * An SVG used as a logo and a PDF in the library have no alt text and want
 * none, so counting every kind would report work that does not exist. An empty
 * string counts as missing: the column is nullable and an editor who clears the
 * field leaves `""` behind, and a reader cannot tell the two apart.
 */
async function mediaFigures(): Promise<MediaFigures> {
  const [total, imagesWithoutAlt, addedThisWeek] = await Promise.all([
    db.media.count(),
    db.media.count({ where: { kind: "IMAGE", OR: [{ alt: null }, { alt: "" }] } }),
    db.media.count({ where: { createdAt: { gte: sevenDaysAgo() } } }),
  ]);

  return { total, imagesWithoutAlt, addedThisWeek };
}

/** Invited accounts are neither: they are counted on the users screen itself. */
async function userFigures(): Promise<UserFigures> {
  const [byStatus, addedThisWeek] = await Promise.all([
    db.user.groupBy({ by: ["status"], _count: { _all: true } }),
    db.user.count({ where: { createdAt: { gte: sevenDaysAgo() } } }),
  ]);

  return {
    active: byStatus.find((row) => row.status === "ACTIVE")?._count._all ?? 0,
    suspended: byStatus.find((row) => row.status === "SUSPENDED")?._count._all ?? 0,
    addedThisWeek,
  };
}

/**
 * The things somebody has to do something about.
 *
 * Derived here rather than assembled in the JSX, for one reason: docs/06
 * section 2 wants this block **absent** when there is nothing to do, not
 * present and empty, and that is a single question — is this list empty — in
 * one place a test can ask. Spelled out in the markup it would be a chain of
 * `&&` that reads true the day a fifth item is added without a guard.
 *
 * The label carries the plural, because "1 pages are still drafts" is the
 * tell-tale of a dashboard nobody read before shipping. `href` is omitted
 * rather than pointed at a screen that does not exist yet: the pages and posts
 * lists arrive in Phase 7, and a link to a 404 is worse than a plain figure.
 */
export type AttentionItem = {
  readonly id: "page-drafts" | "page-changes" | "post-drafts" | "images-without-alt";
  readonly count: number;
  readonly label: string;
  readonly href?: string;
};

export function attentionFrom(summary: DashboardSummary): AttentionItem[] {
  const items: AttentionItem[] = [];

  if (summary.pages && summary.pages.drafts > 0) {
    items.push({
      id: "page-drafts",
      count: summary.pages.drafts,
      label: summary.pages.drafts === 1 ? "page is still a draft" : "pages are still drafts",
    });
  }

  if (summary.pages && summary.pages.unpublishedChanges > 0) {
    items.push({
      id: "page-changes",
      count: summary.pages.unpublishedChanges,
      label:
        summary.pages.unpublishedChanges === 1
          ? "published page has edits that are not live yet"
          : "published pages have edits that are not live yet",
    });
  }

  if (summary.posts && summary.posts.drafts > 0) {
    items.push({
      id: "post-drafts",
      count: summary.posts.drafts,
      label: summary.posts.drafts === 1 ? "post is still a draft" : "posts are still drafts",
    });
  }

  if (summary.media && summary.media.imagesWithoutAlt > 0) {
    items.push({
      id: "images-without-alt",
      count: summary.media.imagesWithoutAlt,
      label:
        summary.media.imagesWithoutAlt === 1 ? "image has no alt text" : "images have no alt text",
      // The media library exists from this phase, so this one can be acted on.
      href: "/admin/media",
    });
  }

  return items;
}
