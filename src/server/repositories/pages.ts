import "server-only";

import { parseSections, type Section } from "@/sections/section";
import { db } from "@/server/db";
import type { Paged } from "@/server/repositories/audit";
import type { PageStatus, PageTemplate, Prisma } from "@/generated/prisma/client";

/**
 * Pages, as the editor reads them — docs/06 section 1, docs/04 sections 5-6.
 *
 * Same three rules as `audit.ts`: explicit row types, no `"use cache"` (this
 * is the draft, read per request by a signed-in editor), pagination as a
 * total plus a page.
 *
 * `getPageDetail` reads `PageSection` rows directly — the **working draft** —
 * through `parseSections`, the same function `src/content/sources/database.ts`
 * uses for the public read. That is deliberate: a section that parses from a
 * fixture or from the live page must parse here too, because this is what the
 * editor's form is built from.
 */
export type PageRow = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly template: PageTemplate;
  readonly status: PageStatus;
  readonly parentId: string | null;
  readonly isServicePage: boolean;
  readonly serviceOrder: number;
  readonly hasUnpublishedChanges: boolean;
  readonly publishedAt: Date | null;
  readonly updatedAt: Date;
};

export type PageQuery = {
  readonly page: number;
  readonly perPage: number;
  /** Matches the title or the slug. */
  readonly q?: string | undefined;
  readonly status?: PageStatus | undefined;
  readonly template?: PageTemplate | undefined;
  readonly isServicePage?: boolean | undefined;
};

const LIST_SELECT = {
  id: true,
  title: true,
  slug: true,
  template: true,
  status: true,
  parentId: true,
  isServicePage: true,
  serviceOrder: true,
  hasUnpublishedChanges: true,
  publishedAt: true,
  updatedAt: true,
} satisfies Prisma.PageSelect;

function whereFrom(query: PageQuery): Prisma.PageWhereInput {
  const clauses: Prisma.PageWhereInput[] = [];

  if (query.q) {
    clauses.push({ OR: [{ title: { contains: query.q } }, { slug: { contains: query.q } }] });
  }
  if (query.status) clauses.push({ status: query.status });
  if (query.template) clauses.push({ template: query.template });
  if (query.isServicePage !== undefined) clauses.push({ isServicePage: query.isServicePage });

  return clauses.length > 0 ? { AND: clauses } : {};
}

export async function listPages(query: PageQuery): Promise<Paged<PageRow>> {
  const where = whereFrom(query);
  const page = Math.max(1, query.page);
  const perPage = Math.min(100, Math.max(1, query.perPage));

  const [rows, total] = await Promise.all([
    db.page.findMany({
      where,
      // The home page's slug is "", which sorts first — fitting, since it is
      // the one page every other page's breadcrumb leads back to.
      orderBy: [{ slug: "asc" }],
      skip: (page - 1) * perPage,
      take: perPage,
      select: LIST_SELECT,
    }),
    db.page.count({ where }),
  ]);

  return { rows, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}

/** The services manager's view — docs/06 section 1: order, icon, summary. */
export type ServicePageRow = PageRow & {
  readonly serviceIcon: string | null;
  readonly serviceSummary: string | null;
};

export async function listServicePages(): Promise<ServicePageRow[]> {
  const rows = await db.page.findMany({
    where: { isServicePage: true },
    orderBy: { serviceOrder: "asc" },
    select: { ...LIST_SELECT, serviceIcon: true, serviceSummary: true },
  });
  return rows;
}

/** A published page's own row for the sitemap preview + exclude-toggle list
    (`/admin/seo/robots-sitemap`, Phase 9b-1) — title, path and today's
    `includeInSitemap` value, nothing a `pages:edit`-only field would need. */
export type SitemapPageRow = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly includeInSitemap: boolean;
};

export async function listSitemapPages(): Promise<SitemapPageRow[]> {
  const rows = await db.page.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ slug: "asc" }],
    select: { id: true, title: true, slug: true, includeInSitemap: true },
  });
  return rows;
}

export type SeoRow = {
  readonly metaTitle: string | null;
  readonly metaDescription: string | null;
  readonly focusKeyword: string | null;
  readonly canonicalUrl: string | null;
  readonly robotsIndex: boolean;
  readonly robotsFollow: boolean;
  readonly ogTitle: string | null;
  readonly ogDescription: string | null;
  readonly ogImageId: string | null;
  readonly twitterCard: string;
  readonly schemaType: string | null;
  readonly schemaExtra: Prisma.JsonValue | null;
};

export type PageDetail = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly template: PageTemplate;
  readonly status: PageStatus;
  readonly parentId: string | null;
  readonly isServicePage: boolean;
  /** The website shows the form under Services, not these sections (D-170). */
  readonly isSimpleService: boolean;
  readonly serviceIcon: string | null;
  readonly serviceSummary: string | null;
  readonly serviceOrder: number;
  readonly includeInSitemap: boolean;
  readonly publishedRevisionId: string | null;
  readonly publishedAt: Date | null;
  readonly hasUnpublishedChanges: boolean;
  readonly updatedAt: Date;
  readonly sections: Section[];
  readonly seo: SeoRow | null;
  readonly revisionCount: number;
  readonly latestRevisionAt: Date | null;
};

export async function getPageDetail(id: string): Promise<PageDetail | null> {
  const page = await db.page.findUnique({
    where: { id },
    include: {
      sections: { orderBy: { sortOrder: "asc" } },
      seo: true,
      revisions: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
      _count: { select: { revisions: true } },
      service: { select: { id: true } },
    },
  });
  if (!page) return null;

  return {
    id: page.id,
    title: page.title,
    slug: page.slug,
    template: page.template,
    status: page.status,
    parentId: page.parentId,
    isServicePage: page.isServicePage,
    isSimpleService: page.service !== null,
    serviceIcon: page.serviceIcon,
    serviceSummary: page.serviceSummary,
    serviceOrder: page.serviceOrder,
    includeInSitemap: page.includeInSitemap,
    publishedRevisionId: page.publishedRevisionId,
    publishedAt: page.publishedAt,
    hasUnpublishedChanges: page.hasUnpublishedChanges,
    updatedAt: page.updatedAt,
    // The same shape `loadPageByPath` builds from the same rows (D-090): a
    // section invalid here would be invalid there too, and this is where an
    // editor should meet that, not a visitor.
    sections: parseSections(
      page.sections.map((section) => ({
        id: section.id,
        type: section.type,
        variant: section.variant,
        isVisible: section.isVisible,
        ...(section.anchor ? { anchor: section.anchor } : {}),
        ...(section.envelope as Record<string, unknown>),
        data: section.data,
      })),
    ),
    seo: page.seo
      ? {
          metaTitle: page.seo.metaTitle,
          metaDescription: page.seo.metaDescription,
          focusKeyword: page.seo.focusKeyword,
          canonicalUrl: page.seo.canonicalUrl,
          robotsIndex: page.seo.robotsIndex,
          robotsFollow: page.seo.robotsFollow,
          ogTitle: page.seo.ogTitle,
          ogDescription: page.seo.ogDescription,
          ogImageId: page.seo.ogImageId,
          twitterCard: page.seo.twitterCard,
          schemaType: page.seo.schemaType,
          schemaExtra: page.seo.schemaExtra,
        }
      : null,
    revisionCount: page._count.revisions,
    latestRevisionAt: page.revisions[0]?.createdAt ?? null,
  };
}

export async function slugAvailable(slug: string, excludeId?: string): Promise<boolean> {
  const existing = await db.page.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === excludeId;
}

export type PageOption = { readonly id: string; readonly title: string; readonly slug: string };

/** Pages to choose from — a breadcrumb parent, a duplicate-from, a `page` link. */
export async function searchPages(q?: string, limit = 20): Promise<PageOption[]> {
  const rows = await db.page.findMany({
    where: q ? { title: { contains: q } } : {},
    orderBy: { title: "asc" },
    take: limit,
    select: { id: true, title: true, slug: true },
  });
  return rows;
}

export type RevisionRow = {
  readonly id: string;
  readonly note: string | null;
  readonly createdAt: Date;
  readonly createdBy: { readonly id: string; readonly name: string } | null;
};

/** Names for the accounts behind a revision's `createdById` — one query, not N. */
async function creatorNames(ids: readonly (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (unique.length === 0) return new Map();

  const users = await db.user.findMany({
    where: { id: { in: unique } },
    select: { id: true, name: true },
  });
  return new Map(users.map((user) => [user.id, user.name]));
}

export async function listRevisions(pageId: string): Promise<RevisionRow[]> {
  const rows = await db.pageRevision.findMany({
    where: { pageId },
    orderBy: { createdAt: "desc" },
    select: { id: true, note: true, createdAt: true, createdById: true },
  });
  const names = await creatorNames(rows.map((row) => row.createdById));

  return rows.map((row) => {
    const name = row.createdById ? names.get(row.createdById) : undefined;
    return {
      id: row.id,
      note: row.note,
      createdAt: row.createdAt,
      createdBy: row.createdById && name ? { id: row.createdById, name } : null,
    };
  });
}
