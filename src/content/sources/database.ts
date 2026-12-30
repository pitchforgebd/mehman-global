import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { entrySlugs } from "@/lib/entry-slugs";
import { mediaFileUrl } from "@/lib/media-url";
import { parseSections } from "@/sections/section";
import { MENU_LIMITS, settingsSchema, menusSchema } from "@/content/contract";
import type { Prisma } from "@/generated/prisma/client";
import type {
  Category,
  ContentSource,
  Crumb,
  ManagedContent,
  Paginated,
  PostQuery,
  PostSummary,
  PublicMenus,
  PublicPage,
  PublicPost,
  PublicSettings,
  ReadOptions,
  Seo,
  ServiceDetail,
  ServiceLink,
  SitemapEntry,
  WelcomePopupContent,
} from "@/content/contract";
import type { LinkIndex } from "@/sections/link";
import type { MenuItem } from "@/content/contract";

/**
 * The Prisma-backed content source — docs/01 section 3.
 *
 * The same ten methods the fixtures implement, reading rows instead of module
 * state. No page component changes when the source does; that was the whole
 * reason for building Phases 1–3 against the contract.
 *
 * **Every read is cached and keyed by `version`.** Passenger may run several
 * Node processes, and an in-memory cache invalidated in one of them would stay
 * stale in the others, so the cache key carries the content version and a
 * publish changes it everywhere at once (docs/01 section 4, D-005).
 *
 * **Everything read back is parsed.** Section `data` is JSON in the database;
 * it goes through the same zod schema the editor writes with, so a row that
 * has drifted throws here instead of rendering a blank band in front of a
 * client. Settings and menus are parsed for the same reason.
 *
 * The Prisma client is imported lazily inside each loader. Importing this
 * module must stay free of side effects: `src/content/index.ts` can reach it
 * even when `CONTENT_SOURCE=fixtures`, which is the state of the Netlify
 * preview and the static export, where there is no database to connect to
 * (D-082, D-084).
 */

const DEFAULT_PER_PAGE = 9;

/** Prisma's enum back to the lowercase names the contract uses. */
const TEMPLATE = {
  HOME: "home",
  STANDARD: "standard",
  SERVICE: "service",
  FORM: "form",
  LEGAL: "standard",
} as const;

function pathOf(slug: string): string {
  return slug === "" ? "/" : `/${slug}`;
}

function seoOf(
  row: { metaTitle: string | null; metaDescription: string | null; robotsIndex: boolean } | null,
  fallbackTitle: string,
  ogImage?: string,
): Seo {
  return {
    title: row?.metaTitle ?? fallbackTitle,
    description: row?.metaDescription ?? "",
    noIndex: row ? !row.robotsIndex : false,
    ...(ogImage ? { ogImage } : {}),
  };
}

/**
 * `SeoMeta.ogImageId` names a `Media` row, not a path — resolved here rather
 * than through a Prisma `include`, since the column has no declared relation
 * (adding one would be a schema migration this phase doesn't need). One
 * extra query per page/post read, both of which are already `"use cache"`.
 */
async function ogImageUrlOf(
  db: Awaited<ReturnType<typeof client>>,
  ogImageId: string | null | undefined,
): Promise<string | undefined> {
  if (!ogImageId) return undefined;
  const media = await db.media.findUnique({
    where: { id: ogImageId },
    select: { fileName: true },
  });
  return media ? `/media/${media.fileName}` : undefined;
}

/** `YYYY-MM-DD`, the shape the fixtures use and the sitemap expects. */
function day(value: Date): string {
  return value.toISOString().slice(0, 10);
}

async function client() {
  const { db } = await import("@/server/db");
  return db;
}

/* ── settings ───────────────────────────────────────────────────────────── */

/**
 * The public subset of the `integrations` row — never the whole thing.
 *
 * That row also holds the encrypted Turnstile secret
 * (`src/server/settings/integrations.ts`), and `settingsSchema.parse()`
 * only checks shape — it has no way to notice an extra field smuggled
 * through. Picking by name here is what keeps the secret out of the
 * cached public object (R8, Phase 9a).
 */
function publicIntegrationsOf(data: Record<string, unknown>): Record<string, unknown> {
  const {
    ga4Id,
    gtmId,
    metaPixelId,
    searchConsoleVerification,
    turnstileSiteKey,
    bingVerification,
    indexNowKey,
  } = data;
  return {
    ga4Id,
    gtmId,
    metaPixelId,
    searchConsoleVerification,
    turnstileSiteKey,
    bingVerification,
    indexNowKey,
  };
}

async function loadSettings(version: number): Promise<PublicSettings> {
  "use cache";
  cacheTag("settings", `v:${version}`);
  cacheLife("max");

  const db = await client();
  const rows = await db.siteSetting.findMany();
  const group = (key: string): Record<string, unknown> =>
    (rows.find((row) => row.group === key)?.data as Record<string, unknown> | undefined) ?? {};

  const contact = group("contact");
  const { offices, ...rest } = contact;
  const headerFooter = group("header-footer");

  // Parsed, not cast: the admin writes these groups, and a setting that has
  // drifted should name itself here rather than reach a template.
  return settingsSchema.parse({
    ...group("general"),
    contact: rest,
    offices,
    social: group("social").profiles ?? [],
    seo: group("seo"),
    branding: group("branding"),
    headerCtas: headerFooter.headerCtas ?? {},
    footer: headerFooter.footer ?? {},
    popups: group("popups"),
    maintenance: group("maintenance"),
    integrations: publicIntegrationsOf(group("integrations")),
    crawl: group("crawl"),
  });
}

/* ── menus ──────────────────────────────────────────────────────────────── */

type MenuRow = {
  id: string;
  parentId: string | null;
  label: string;
  link: unknown;
  description: string | null;
  icon: string | null;
  isVisible: boolean;
};

/**
 * Rebuilds the tree from flat rows; `{ kind: "none" }` is stored for a null link.
 *
 * Trimmed to the limits rather than refused by the schema below: the menus are
 * on every page, so one row too many would take the whole site down.
 */
function toItems(rows: MenuRow[], parentId: string | null, limit: number): MenuItem[] {
  return rows
    .filter((row) => row.parentId === parentId && row.isVisible)
    .slice(0, limit)
    .map((row) => {
      const link = row.link as { kind?: string } | null;
      const children = toItems(rows, row.id, MENU_LIMITS.children);
      return {
        label: row.label.slice(0, MENU_LIMITS.label),
        link: !link || link.kind === "none" ? null : (link as MenuItem["link"]),
        ...(row.description
          ? { description: row.description.slice(0, MENU_LIMITS.description) }
          : {}),
        ...(row.icon ? { icon: row.icon } : {}),
        ...(children.length ? { children } : {}),
      };
    });
}

async function loadMenus(version: number): Promise<PublicMenus> {
  "use cache";
  cacheTag("menus", `v:${version}`);
  cacheLife("max");

  const db = await client();
  const menus = await db.menu.findMany({
    include: { items: { orderBy: { sortOrder: "asc" } } },
    orderBy: { key: "asc" },
  });

  const byKey = (key: "header" | "legal"): MenuItem[] => {
    const menu = menus.find((row) => row.key === key);
    return menu ? toItems(menu.items, null, MENU_LIMITS[key]) : [];
  };

  return menusSchema.parse({
    header: byKey("header"),
    legal: byKey("legal"),
    // The footer is several menus, one per column, and each column's heading
    // is the menu's own name.
    footer: menus
      .filter((menu) => menu.key.startsWith("footer-"))
      .map((menu) => ({ title: menu.name, items: toItems(menu.items, null, MENU_LIMITS.footer) })),
  });
}

/* ── pages ──────────────────────────────────────────────────────────────── */

/**
 * The sections array out of a `PageRevision.snapshot` — `{ title, sections[],
 * seo }` per that model's own comment. Thrown rather than defaulted to `[]`:
 * a snapshot only ever gets here by way of `publishPage`, which always writes
 * a `sections` array, so one missing means the row is corrupt, and a page
 * that corrupt should fail loudly the same way a bad `PageSection` row does
 * in `parseSections`, not render blank in front of a visitor.
 */
function snapshotSections(snapshot: unknown): unknown[] {
  const sections = (snapshot as { sections?: unknown } | null)?.sections;
  if (!Array.isArray(sections)) {
    throw new Error("A published revision's snapshot has no sections array");
  }
  return sections;
}

async function loadPageByPath(path: string, version: number): Promise<PublicPage | null> {
  "use cache";
  cacheTag("pages", `page:${path}`, `v:${version}`);
  cacheLife("max");

  const db = await client();
  const slug = path === "/" ? "" : path.replace(/^\//, "");

  const page = await db.page.findUnique({
    where: { slug },
    include: {
      sections: { orderBy: { sortOrder: "asc" } },
      seo: true,
      publishedRevision: { select: { snapshot: true } },
      service: { include: { image: { select: { fileName: true } } } },
    },
  });

  // A missing page is null, never an empty page: an unfinished route should
  // 404 rather than render a blank frame.
  if (!page || page.status !== "PUBLISHED") return null;

  // D-108: a page publishes a revision the first time it goes through this
  // flow, so a page nobody has published yet (all 18 seeded pages, until an
  // editor publishes them) has `publishedRevisionId: null` and falls back to
  // the live rows exactly as this always read them — nothing published
  // through the old, direct-write path regresses. Once `publishedRevisionId`
  // is set, this is the one thing that makes Publish real: a draft edit is
  // no longer live the moment any page's cache tag happens to bump.
  //
  // A service kept as the simple form draws that instead, so its sections are
  // neither read nor able to break the page (D-170).
  const sections = page.service
    ? []
    : page.publishedRevisionId && page.publishedRevision
      ? parseSections(snapshotSections(page.publishedRevision.snapshot))
      : parseSections(
          page.sections.map((section) => ({
            id: section.id,
            type: section.type,
            variant: section.variant,
            isVisible: section.isVisible,
            ...(section.anchor ? { anchor: section.anchor } : {}),
            ...(section.envelope as Record<string, unknown>),
            data: section.data,
          })),
        );

  const service = page.service
    ? {
        ...servicePhoto(
          page.publishedRevision,
          page.sections.filter((section) => section.type === "page-hero"),
        ),
        ...serviceDetailOf(page.service),
      }
    : undefined;
  const ogImage = (await ogImageUrlOf(db, page.seo?.ogImageId)) ?? service?.image;
  const seo = seoOf(page.seo, page.title, ogImage);

  return {
    id: page.id,
    path: pathOf(page.slug),
    title: page.title,
    template: TEMPLATE[page.template],
    ...(page.parentId ? { parentId: page.parentId } : {}),
    sections,
    seo: seo.description ? seo : { ...seo, description: service?.shortDescription ?? "" },
    updatedAt: day(page.updatedAt),
    showInSitemap: page.includeInSitemap,
    ...(service ? { service } : {}),
  };
}

type ServiceDetailRow = Prisma.ServiceDetailGetPayload<{
  include: { image: { select: { fileName: true } } };
}>;

function serviceDetailOf(row: ServiceDetailRow): ServiceDetail {
  return {
    ...(row.category ? { category: row.category } : {}),
    ...(row.subtitle ? { subtitle: row.subtitle } : {}),
    ...(row.shortDescription ? { shortDescription: row.shortDescription } : {}),
    ...(row.longDescription ? { longDescription: row.longDescription } : {}),
    ...(row.image ? { image: `/media/${row.image.fileName}` } : {}),
    ...(row.imageAlt ? { imageAlt: row.imageAlt } : {}),
  };
}

/* ── posts ──────────────────────────────────────────────────────────────── */

/** The bucket boundary a `SCHEDULED` post's `publishedAt` is compared against. */
function scheduleCutoff(scheduleBucket: number): Date {
  return new Date(scheduleBucket * 5 * 60 * 1000);
}

/**
 * `PUBLISHED`, or `SCHEDULED` whose time has come — docs/04 section 7.
 *
 * The cron that proactively bumps `ContentVersion` every five minutes so a
 * scheduled post appears without anyone else happening to publish something
 * else first is Phase 8's (`cron endpoints: … scheduled-posts`). This is the
 * other half, and the one that is a correctness bug without: the query
 * itself has to know a `SCHEDULED` post can already be due, or it stays
 * invisible forever rather than merely late.
 */
function visiblePostWhere(scheduleBucket: number): Prisma.PostWhereInput {
  return {
    OR: [
      { status: "PUBLISHED" },
      { status: "SCHEDULED", publishedAt: { lte: scheduleCutoff(scheduleBucket) } },
    ],
  };
}

type PostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  publishedAt: Date | null;
  readingMins: number;
  cover: { fileName: string; alt: string | null } | null;
  categories: { category: { id: string; name: string } }[];
};

function toSummary(post: PostRow): PostSummary {
  const category = post.categories[0]?.category;
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt ?? "",
    categoryId: category?.id ?? "",
    categoryName: category?.name ?? "",
    ...(post.cover ? { cover: `/media/${post.cover.fileName}` } : {}),
    ...(post.cover?.alt ? { coverAlt: post.cover.alt } : {}),
    publishedAt: post.publishedAt ? day(post.publishedAt) : "",
    readingMinutes: post.readingMins,
  };
}

const POST_INCLUDE = {
  cover: { select: { fileName: true, alt: true } },
  categories: { include: { category: { select: { id: true, name: true } } } },
} as const;

async function loadPosts(
  page: number,
  perPage: number,
  categoryId: string | undefined,
  version: number,
  scheduleBucket: number,
): Promise<Paginated<PostSummary>> {
  "use cache";
  cacheTag("posts", `v:${version}`, `sb:${scheduleBucket}`);
  cacheLife("max");

  const db = await client();
  const where: Prisma.PostWhereInput = {
    AND: [
      visiblePostWhere(scheduleBucket),
      ...(categoryId ? [{ categories: { some: { categoryId } } }] : []),
    ],
  };

  const [rows, total] = await Promise.all([
    db.post.findMany({
      where,
      include: POST_INCLUDE,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.post.count({ where }),
  ]);

  return {
    items: rows.map(toSummary),
    page,
    perPage,
    total,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

async function loadPostBySlug(
  slug: string,
  version: number,
  scheduleBucket: number,
): Promise<PublicPost | null> {
  "use cache";
  cacheTag("posts", `post:${slug}`, `v:${version}`, `sb:${scheduleBucket}`);
  cacheLife("max");

  const db = await client();
  const post = await db.post.findUnique({
    where: { slug },
    include: { ...POST_INCLUDE, seo: true },
  });

  if (!post) return null;
  const visible =
    post.status === "PUBLISHED" ||
    (post.status === "SCHEDULED" &&
      !!post.publishedAt &&
      post.publishedAt <= scheduleCutoff(scheduleBucket));
  if (!visible) return null;

  const ogImage = await ogImageUrlOf(db, post.seo?.ogImageId);

  return {
    ...toSummary(post),
    body: post.body,
    seo: seoOf(post.seo, post.title, ogImage),
    // The byline is two columns on the post, not the author's user row
    // (D-094): it differs per post, and a post keeps its byline after the
    // account that wrote it is gone.
    ...(post.bylineName
      ? {
          author: {
            name: post.bylineName,
            ...(post.bylineRole ? { role: post.bylineRole } : {}),
          },
        }
      : {}),
  };
}

/* ── services, categories, sitemap ──────────────────────────────────────── */

/**
 * A service with no picture of its own shows the photograph from the top of
 * its page as it was built from sections. Read from what is published, like the page itself;
 * a page with no hero photograph gets a card without one.
 */
function servicePhoto(
  published: { snapshot: unknown } | null,
  rows: readonly { data: unknown }[],
): { image?: string } {
  type Row = { type?: unknown; data?: unknown };
  const sections = (published?.snapshot as { sections?: Row[] } | null | undefined)?.sections;
  // Every page draws the service list, so a snapshot that cannot be read costs
  // this card its photograph and nothing else.
  const hero: Row | undefined = published
    ? Array.isArray(sections)
      ? sections.find((section) => section.type === "page-hero")
      : undefined
    : rows[0];
  const media = (hero?.data as { media?: { src?: unknown } } | undefined)?.media;
  return typeof media?.src === "string" && media.src ? { image: media.src } : {};
}

async function loadServices(version: number): Promise<ServiceLink[]> {
  "use cache";
  cacheTag("pages", `v:${version}`);
  cacheLife("max");

  const db = await client();
  const rows = await db.page.findMany({
    where: { isServicePage: true, status: "PUBLISHED" },
    orderBy: { serviceOrder: "asc" },
    select: {
      id: true,
      title: true,
      serviceSummary: true,
      serviceIcon: true,
      publishedRevision: { select: { snapshot: true } },
      sections: { where: { type: "page-hero" }, take: 1, orderBy: { sortOrder: "asc" } },
      service: { include: { image: { select: { fileName: true } } } },
    },
  });

  return rows.map((row) => {
    const detail = row.service ? serviceDetailOf(row.service) : null;
    return {
      ...servicePhoto(row.publishedRevision, row.sections),
      ...(detail?.image ? { image: detail.image } : {}),
      ...(detail?.imageAlt ? { imageAlt: detail.imageAlt } : {}),
      id: row.id,
      // The service *is* the page; one id, so a link to either resolves the same.
      pageId: row.id,
      title: row.title,
      summary: detail?.shortDescription ?? row.serviceSummary ?? "",
      icon: row.serviceIcon ?? "suitcase",
      ...(detail?.category ? { category: detail.category } : {}),
      showOnHome: row.service?.showOnHome ?? true,
    };
  });
}

async function loadCategories(version: number, scheduleBucket: number): Promise<Category[]> {
  "use cache";
  cacheTag("posts", `v:${version}`, `sb:${scheduleBucket}`);
  cacheLife("max");

  const db = await client();
  const rows = await db.postCategory.findMany({
    include: {
      _count: { select: { posts: { where: { post: visiblePostWhere(scheduleBucket) } } } },
    },
    // Editorial order, not alphabetical (D-094): the fixtures put Corridors
    // first because that is the one a visitor is most likely to want, and the
    // database has to agree with them. `name` breaks the tie so the order is
    // total — two categories at the same position would otherwise come back in
    // whatever order InnoDB felt like, and the chips would move between
    // renders.
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  // Only categories that actually have posts: an empty filter chip is a
  // promise of content that is not there.
  return rows
    .map((row) => ({ id: row.id, slug: row.slug, name: row.name, count: row._count.posts }))
    .filter((category) => category.count > 0);
}

async function loadSitemap(version: number, scheduleBucket: number): Promise<SitemapEntry[]> {
  "use cache";
  cacheTag("pages", "posts", "managed", `v:${version}`, `sb:${scheduleBucket}`);
  cacheLife("max");

  const db = await client();
  const [pages, posts, categories, offerings, clients, countries, team] = await Promise.all([
    db.page.findMany({
      where: { status: "PUBLISHED", includeInSitemap: true },
      select: { slug: true, updatedAt: true },
    }),
    db.post.findMany({
      where: visiblePostWhere(scheduleBucket),
      select: { slug: true, publishedAt: true, cover: { select: { fileName: true } } },
      orderBy: { publishedAt: "desc" },
    }),
    db.postCategory.findMany({
      where: { posts: { some: { post: visiblePostWhere(scheduleBucket) } } },
      select: { slug: true },
    }),
    db.offering.findMany({
      where: { isVisible: true },
      select: { kind: true, slug: true, updatedAt: true },
      orderBy: { sortOrder: "asc" },
    }),
    db.client.findMany({
      select: { id: true, name: true, slug: true, isVisible: true, updatedAt: true },
      orderBy: { createdAt: "asc" },
    }),
    db.country.findMany({ orderBy: { createdAt: "asc" } }),
    db.teamMember.findMany({ where: { isVisible: true }, select: { updatedAt: true } }),
  ]);
  const slugs = entrySlugs(clients, "client");
  const countrySlugs = entrySlugs(countries, "country");
  // A country with only a name has a page, but nothing on it worth indexing.
  const described = countries.filter(
    (row) =>
      row.isVisible && (row.cities ?? row.work ?? row.shortDescription ?? row.longDescription),
  );
  const listed = (kind: (typeof offerings)[number]["kind"], base: string): SitemapEntry[] => {
    const rows = offerings.filter((row) => row.kind === kind);
    const latest = rows
      .map((row) => day(row.updatedAt))
      .sort()
      .at(-1);
    // An empty list page has nothing to index yet.
    if (!latest) return [];
    return [
      { path: base, updatedAt: latest },
      ...rows.map((row) => ({ path: `${base}/${row.slug}`, updatedAt: day(row.updatedAt) })),
    ];
  };

  const newest = posts[0]?.publishedAt ? day(posts[0].publishedAt) : "2026-01-01";

  return [
    ...pages.map((page) => ({
      path: pathOf(page.slug),
      updatedAt: day(page.updatedAt),
      changeFrequency: "monthly" as const,
      priority: page.slug === "" ? 1 : 0.7,
    })),
    ...listed("JOB_CATEGORY", "/job-categories"),
    ...listed("EMPLOYER_SOLUTION", "/for-employers"),
    ...clients
      .filter((row) => row.isVisible)
      .map((row) => ({
        path: `/clients/${slugs.get(row.id) ?? row.id}`,
        updatedAt: day(row.updatedAt),
      })),
    ...(described.length > 0
      ? [
          {
            path: "/countries",
            updatedAt: day(new Date(Math.max(...described.map((row) => row.updatedAt.getTime())))),
          },
        ]
      : []),
    ...described.map((row) => ({
      path: `/countries/${countrySlugs.get(row.id) ?? row.id}`,
      updatedAt: day(row.updatedAt),
    })),
    // An empty team page has nothing to index yet.
    ...(team.length > 0
      ? [
          {
            path: "/team",
            updatedAt: day(new Date(Math.max(...team.map((row) => row.updatedAt.getTime())))),
          },
        ]
      : []),
    { path: "/blog", updatedAt: newest, changeFrequency: "weekly" as const, priority: 0.6 },
    ...categories.map((category) => ({
      path: `/blog/category/${category.slug}`,
      updatedAt: newest,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
    ...posts.map((post) => ({
      path: `/blog/${post.slug}`,
      updatedAt: post.publishedAt ? day(post.publishedAt) : newest,
      changeFrequency: "yearly" as const,
      priority: 0.5,
      ...(post.cover ? { images: [mediaFileUrl(`/media/${post.cover.fileName}`)] } : {}),
    })),
  ];
}

/* ── breadcrumbs and the link index ─────────────────────────────────────── */

async function loadBreadcrumbs(pageId: string, version: number): Promise<Crumb[]> {
  "use cache";
  cacheTag("pages", `v:${version}`);
  cacheLife("max");

  const db = await client();
  const rows = await db.page.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, title: true, slug: true, parentId: true },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));

  const trail: Crumb[] = [];
  // Walk up to the root, with a depth cap: a parent cycle introduced in the
  // CMS would otherwise hang the render rather than show a short trail.
  for (let id: string | null | undefined = pageId, depth = 0; id && depth < 6; depth += 1) {
    const row = byId.get(id);
    if (!row) break;
    trail.unshift({ label: row.title, href: pathOf(row.slug) });
    id = row.parentId;
  }

  const home = rows.find((row) => row.slug === "");
  if (home && trail[0]?.href !== "/") trail.unshift({ label: home.title, href: "/" });

  // The page itself is not a link: it is where the visitor already is.
  const last = trail[trail.length - 1];
  if (last) delete last.href;

  return trail.length > 1 ? trail : [];
}

async function loadLinkIndex(version: number): Promise<LinkIndex> {
  "use cache";
  cacheTag("pages", "posts", "media", "settings", `v:${version}`);
  cacheLife("max");

  const db = await client();
  const [pages, posts, media, settings] = await Promise.all([
    // Only what a visitor can open; `resolveOrNull` leaves out the rest.
    db.page.findMany({ where: { status: "PUBLISHED" }, select: { id: true, slug: true } }),
    db.post.findMany({
      where: { status: { in: ["PUBLISHED", "SCHEDULED"] } },
      select: { id: true, slug: true },
    }),
    db.media.findMany({ select: { id: true, fileName: true } }),
    loadSettings(version),
  ]);

  return {
    pages: {
      ...Object.fromEntries(pages.map((page) => [page.id, pathOf(page.slug)])),
      // The blog index is a template, not a Page record (docs/03 section 1),
      // so nothing in the pages table resolves it — but menus link to it.
      blog: "/blog",
    },
    posts: Object.fromEntries(posts.map((post) => [post.id, `/blog/${post.slug}`])),
    files: Object.fromEntries(media.map((file) => [file.id, `/media/${file.fileName}`])),
    phone: settings.contact.phone,
  };
}

/* ── dashboard-managed content ──────────────────────────────────────────── */

/**
 * One cached read for everything the admin's Gallery, Videos, Clients and
 * Company documents screens manage (`readManagedContent`). Tag `managed` is
 * dropped by `publishContent(["managed"])`.
 */
async function loadManaged(version: number): Promise<ManagedContent> {
  "use cache";
  cacheTag("managed", "media", `v:${version}`);
  cacheLife("max");

  const [db, { readManagedContent }] = await Promise.all([
    client(),
    import("@/server/repositories/managed-public"),
  ]);
  return readManagedContent(db);
}

/**
 * The welcome popup for this moment.
 *
 * "Now" is the start of the request's five-minute bucket, for the reason
 * `ReadOptions.scheduleBucket` gives; the browser checks the end time again.
 */
async function loadWelcomePopup(
  version: number,
  scheduleBucket: number,
): Promise<WelcomePopupContent | null> {
  "use cache";
  cacheTag("managed", "media", `v:${version}`, `sb:${scheduleBucket}`);
  cacheLife("max");

  const [db, { readWelcomePopup }] = await Promise.all([
    client(),
    import("@/server/repositories/managed-public"),
  ]);
  return readWelcomePopup(db, scheduleCutoff(scheduleBucket));
}

/* ── the source ─────────────────────────────────────────────────────────── */

export const databaseSource: ContentSource = {
  getManaged: (opts: ReadOptions) => loadManaged(opts.version),
  getWelcomePopup: (opts: ReadOptions) => loadWelcomePopup(opts.version, opts.scheduleBucket),
  getSettings: (opts: ReadOptions) => loadSettings(opts.version),
  getMenus: (opts: ReadOptions) => loadMenus(opts.version),
  getPageByPath: (path: string, opts: ReadOptions) => loadPageByPath(path, opts.version),

  getPostBySlug: (slug: string, opts: ReadOptions) =>
    loadPostBySlug(slug, opts.version, opts.scheduleBucket),
  listPosts: (query: PostQuery, opts: ReadOptions) =>
    loadPosts(
      Math.max(1, query.page ?? 1),
      query.perPage ?? DEFAULT_PER_PAGE,
      query.categoryId,
      opts.version,
      opts.scheduleBucket,
    ),

  listServices: (opts: ReadOptions) => loadServices(opts.version),
  listCategories: (opts: ReadOptions) => loadCategories(opts.version, opts.scheduleBucket),
  listSitemapEntries: (opts: ReadOptions) => loadSitemap(opts.version, opts.scheduleBucket),
  getBreadcrumbs: (pageId: string, opts: ReadOptions) => loadBreadcrumbs(pageId, opts.version),
  getLinkIndex: (opts: ReadOptions) => loadLinkIndex(opts.version),
};
