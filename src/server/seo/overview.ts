import "server-only";

import { db } from "@/server/db";

/**
 * The `/admin/seo/overview` aggregation — docs/08 section B2, docs/14 Phase
 * 9b-2 Stage 2.
 *
 * Computed fresh on every call: no cache, no stored score, no new table. The
 * audit log's own filters make the same call for the same reason — this is
 * an admin-only, `seo:manage`-gated, infrequent read, and a stored score that
 * drifts from the content it describes is worse than the extra queries.
 *
 * **Health score.** The percentage of published pages + posts that have a
 * "complete" SEO entry — a non-empty meta title and a non-empty meta
 * description, whether set directly or inherited from the content's own
 * title/excerpt (`SeoMeta.metaTitle ?? title`, same fallback
 * `src/content/sources/database.ts`'s `seoOf` uses for the public read).
 * This is legible and matches what the per-page checklist (docs/08 B1)
 * already treats as the two fields that matter most; it is deliberately not
 * a weighted multi-factor score, which would need its own documentation and
 * would drift from the on-page checks the SEO tab already shows live.
 *
 * **Orphan detection.** A published page is orphaned if its id appears in no
 * menu item's link and in no other *published* page's or post's own
 * rendered content. The reachability set is built in one pass: every
 * `MenuItem.link`, every published `PageSection.data`, and every published
 * `Post.body` are walked recursively for any nested `{ kind: "page",
 * pageId }` / `{ kind: "post", postId }` shape (`src/sections/link.ts`'s
 * `linkValueSchema`) — this is cheap (three queries, no N+1) and catches a
 * link wherever a section type nests it (a card, a CTA band, a related-
 * services list, …) without needing per-section-type knowledge. A post body
 * is a Tiptap document whose link marks store a raw `href`, not a
 * `LinkValue`, so walking it is a defensive no-op today rather than a real
 * signal — kept anyway because it costs nothing and stops being a no-op the
 * day an editor-level internal-link picker is added to Tiptap. The home
 * page (slug `""`) is excluded from orphan checks: it is reachable by
 * definition (the logo, `/`) and flagging it would be noise, not a finding.
 */

export type SeoIssueSeverity = "error" | "warning";

export type SeoIssue = {
  readonly id: string;
  readonly severity: SeoIssueSeverity;
  readonly entityType: "page" | "post" | "category";
  readonly entityId: string;
  readonly title: string;
  readonly path: string;
  readonly issue: string;
  readonly fixHref: string;
};

export type SeoOverview = {
  readonly healthScore: number;
  readonly publishedCount: number;
  readonly completeCount: number;
  readonly issues: readonly SeoIssue[];
};

type EffectiveEntry = {
  readonly entityType: "page" | "post" | "category";
  readonly id: string;
  readonly label: string;
  readonly path: string;
  readonly fixHref: string;
  readonly effectiveTitle: string;
  readonly effectiveDescription: string;
  readonly hasSeoRow: boolean;
};

/** Recursively collects every `{ kind: "page", pageId }` / `{ kind: "post",
    postId }` reference nested anywhere inside a JSON value — menu item
    links, section data, post bodies. One generic walk rather than one
    reader per section type or per JSON shape. */
function collectLinkedIds(
  value: unknown,
  pageIds: Set<string>,
  postIds: Set<string>,
  depth = 0,
): void {
  if (depth > 12 || value === null || typeof value !== "object") return;

  if (Array.isArray(value)) {
    for (const item of value) collectLinkedIds(item, pageIds, postIds, depth + 1);
    return;
  }

  const obj = value as Record<string, unknown>;
  if (obj.kind === "page" && typeof obj.pageId === "string") pageIds.add(obj.pageId);
  if (obj.kind === "post" && typeof obj.postId === "string") postIds.add(obj.postId);

  for (const key of Object.keys(obj)) collectLinkedIds(obj[key], pageIds, postIds, depth + 1);
}

function pathOfSlug(slug: string): string {
  return slug === "" ? "/" : `/${slug}`;
}

/** Groups entries by a non-empty key, each group a duplicate issue batch.
    Entries with an empty value for the field are never grouped together —
    two blank descriptions are not a "duplicate", they are two separate
    missing-description issues. */
function duplicateGroups(
  entries: readonly EffectiveEntry[],
  keyOf: (entry: EffectiveEntry) => string,
): Map<string, EffectiveEntry[]> {
  const groups = new Map<string, EffectiveEntry[]>();
  for (const entry of entries) {
    const key = keyOf(entry).trim().toLowerCase();
    if (!key) continue;
    const group = groups.get(key) ?? [];
    group.push(entry);
    groups.set(key, group);
  }
  for (const [key, group] of groups) {
    if (group.length < 2) groups.delete(key);
  }
  return groups;
}

export async function getSeoOverview(): Promise<SeoOverview> {
  const [pages, posts, categories, menuItems, sections] = await Promise.all([
    db.page.findMany({
      where: { status: "PUBLISHED" },
      select: {
        id: true,
        title: true,
        slug: true,
        seo: { select: { metaTitle: true, metaDescription: true } },
      },
    }),
    db.post.findMany({
      where: { status: "PUBLISHED" },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        body: true,
        seo: { select: { metaTitle: true, metaDescription: true } },
      },
    }),
    db.postCategory.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        seo: { select: { metaTitle: true, metaDescription: true } },
      },
    }),
    db.menuItem.findMany({ select: { link: true } }),
    db.pageSection.findMany({ where: { page: { status: "PUBLISHED" } }, select: { data: true } }),
  ]);

  /* ── reachability (orphan pages) ─────────────────────────────────────── */

  const linkedPageIds = new Set<string>();
  const linkedPostIds = new Set<string>();
  for (const item of menuItems) collectLinkedIds(item.link, linkedPageIds, linkedPostIds);
  for (const section of sections) collectLinkedIds(section.data, linkedPageIds, linkedPostIds);
  for (const post of posts) collectLinkedIds(post.body, linkedPageIds, linkedPostIds);

  /* ── effective title/description, per entity ─────────────────────────── */

  const pageEntries: EffectiveEntry[] = pages.map((page) => ({
    entityType: "page",
    id: page.id,
    label: page.title,
    path: pathOfSlug(page.slug),
    fixHref: `/admin/pages/${page.id}?tab=seo`,
    effectiveTitle: page.seo?.metaTitle ?? page.title,
    effectiveDescription: page.seo?.metaDescription ?? "",
    hasSeoRow: page.seo !== null,
  }));

  const postEntries: EffectiveEntry[] = posts.map((post) => ({
    entityType: "post",
    id: post.id,
    label: post.title,
    path: `/blog/${post.slug}`,
    fixHref: `/admin/posts/${post.id}?tab=seo`,
    effectiveTitle: post.seo?.metaTitle ?? post.title,
    effectiveDescription: post.seo?.metaDescription ?? post.excerpt ?? "",
    hasSeoRow: post.seo !== null,
  }));

  const categoryEntries: EffectiveEntry[] = categories.map((category) => ({
    entityType: "category",
    id: category.id,
    label: category.name,
    path: `/blog/category/${category.slug}`,
    fixHref: "/admin/posts/categories",
    effectiveTitle: category.seo?.metaTitle ?? category.name,
    effectiveDescription: category.seo?.metaDescription ?? category.description ?? "",
    hasSeoRow: category.seo !== null,
  }));

  const allEntries = [...pageEntries, ...postEntries, ...categoryEntries];

  /* ── health score — published pages + posts only, docs/08 B2 ─────────── */

  const scored = [...pageEntries, ...postEntries];
  const completeCount = scored.filter(
    (entry) => entry.effectiveTitle.trim() !== "" && entry.effectiveDescription.trim() !== "",
  ).length;
  const healthScore = scored.length === 0 ? 100 : Math.round((completeCount / scored.length) * 100);

  /* ── issues ────────────────────────────────────────────────────────────── */

  const issues: SeoIssue[] = [];

  for (const entry of scored) {
    const missingTitle = entry.effectiveTitle.trim() === "";
    const missingDescription = entry.effectiveDescription.trim() === "";
    if (!missingTitle && !missingDescription) continue;

    const what =
      missingTitle && missingDescription
        ? "meta title and meta description"
        : missingTitle
          ? "meta title"
          : "meta description";

    issues.push({
      id: `missing:${entry.entityType}:${entry.id}`,
      severity: !entry.hasSeoRow ? "error" : "warning",
      entityType: entry.entityType,
      entityId: entry.id,
      title: entry.label,
      path: entry.path,
      issue: `Missing ${what}`,
      fixHref: entry.fixHref,
    });
  }

  for (const [, group] of duplicateGroups(allEntries, (entry) => entry.effectiveTitle)) {
    for (const entry of group) {
      issues.push({
        id: `dup-title:${entry.entityType}:${entry.id}`,
        severity: "warning",
        entityType: entry.entityType,
        entityId: entry.id,
        title: entry.label,
        path: entry.path,
        issue: `Duplicate title, shared with ${group.length - 1} other ${group.length - 1 === 1 ? "entry" : "entries"}`,
        fixHref: entry.fixHref,
      });
    }
  }

  for (const [, group] of duplicateGroups(allEntries, (entry) => entry.effectiveDescription)) {
    for (const entry of group) {
      issues.push({
        id: `dup-desc:${entry.entityType}:${entry.id}`,
        severity: "warning",
        entityType: entry.entityType,
        entityId: entry.id,
        title: entry.label,
        path: entry.path,
        issue: `Duplicate description, shared with ${group.length - 1} other ${group.length - 1 === 1 ? "entry" : "entries"}`,
        fixHref: entry.fixHref,
      });
    }
  }

  for (const page of pageEntries) {
    if (page.path === "/") continue; // home is reachable by definition
    if (linkedPageIds.has(page.id)) continue;
    issues.push({
      id: `orphan:page:${page.id}`,
      severity: "warning",
      entityType: "page",
      entityId: page.id,
      title: page.label,
      path: page.path,
      issue: "Not linked from any menu or page",
      fixHref: `/admin/pages/${page.id}`,
    });
  }

  return {
    healthScore,
    publishedCount: scored.length,
    completeCount,
    issues,
  };
}
