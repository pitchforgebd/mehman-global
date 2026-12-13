import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageTemplate } from "@/components/site/PageTemplate";
import { content, readOptions } from "@/content";
import { requireScreen } from "@/server/auth/guards";
import { getPageDetail } from "@/server/repositories/pages";
import { getPreviewLinkIndex } from "@/server/repositories/preview";
import type { PublicPage, Seo } from "@/content/contract";
import type { SectionContext } from "@/sections/context";
import { db } from "@/server/db";
import { readManagedContent } from "@/server/repositories/managed-public";

export const instant = false;

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

/** Same mapping `database.ts`'s `loadPageByPath` uses for the live enum. */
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

function day(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** The same minimal mapping `database.ts`'s `seoOf` makes off the live row. */
function seoOf(
  seo: { metaTitle: string | null; metaDescription: string | null; robotsIndex: boolean } | null,
  fallbackTitle: string,
): Seo {
  return {
    title: seo?.metaTitle ?? fallbackTitle,
    description: seo?.metaDescription ?? "",
    noIndex: seo ? !seo.robotsIndex : false,
  };
}

/**
 * The draft preview — docs/04 section 6.
 *
 * Built from `getPageDetail`'s draft, never the published revision: this is
 * what is about to be reviewed, which is the point of a preview existing at
 * all. It reuses the public site's own `PageTemplate` and `SectionRenderer`
 * fed admin-sourced data, rather than a second content pipeline — the same
 * reasoning `database.ts`'s own read path follows for a visitor.
 *
 * Settings, services, posts and breadcrumbs come from the live `content`
 * source: those are not part of a page's own draft (docs/04 section 5's
 * Settings-tab fields have no draft form, and the other three describe the
 * rest of the site, not this page). Only the link index is read fresh and
 * uncached, through `getPreviewLinkIndex`, since a page just created in this
 * same session must resolve immediately rather than wait for the next
 * version bump.
 */
export default async function PagePreview({ params }: { params: Promise<{ id: string }> }) {
  await requireScreen("pages:view");
  const { id } = await params;

  const page = await getPageDetail(id);
  if (!page) notFound();

  const publicPage: PublicPage = {
    id: page.id,
    path: pathOf(page.slug),
    title: page.title,
    template: TEMPLATE[page.template],
    ...(page.parentId ? { parentId: page.parentId } : {}),
    sections: page.sections,
    seo: seoOf(page.seo, page.title),
    updatedAt: day(page.updatedAt),
    showInSitemap: page.includeInSitemap,
  };

  const opts = await readOptions();
  const [settings, services, posts, linkIndex, breadcrumbs, managed] = await Promise.all([
    content.getSettings(opts),
    content.listServices(opts),
    content.listPosts({ perPage: 6 }, opts),
    getPreviewLinkIndex(),
    content.getBreadcrumbs(page.id, opts),
    // Uncached, like the link index: a gallery image added a moment ago must show.
    readManagedContent(db),
  ]);

  const ctx: SectionContext = {
    linkIndex,
    settings,
    services,
    posts: posts.items,
    managed,
    currentPageId: page.id,
    breadcrumbs,
  };

  return (
    <div className="-mx-4 -my-6 sm:-mx-6 sm:-my-8">
      <div className="sticky top-14 z-20 border-b border-rule bg-warning/10 px-4 py-2 text-center text-sm text-ink">
        Previewing the draft — this is not necessarily what visitors see.
      </div>
      <PageTemplate page={publicPage} ctx={ctx} />
    </div>
  );
}
