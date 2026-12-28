import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { JsonLd } from "@/components/site/JsonLd";
import { PageTemplate } from "@/components/site/PageTemplate";
import { WelcomePopup } from "@/components/site/WelcomePopup";
import { content, readOptions } from "@/content";
import { env } from "@/env";
import { mediaFileUrl } from "@/lib/media-url";
import { ogImageFallbackUrl } from "@/lib/og-image";
import { verificationOf } from "@/lib/seo-verification";
import { pageGraph } from "@/server/seo/schema";
import { routes } from "@/content/fixtures/routes";
import type { SectionContext } from "@/sections/context";

/**
 * Every public page — docs/03 section 1.
 *
 * One resolver for all of them, because a page is its path plus an ordered
 * list of sections and nothing else. A separate route file per page would be
 * eighteen copies of this, and the CMS can create a nineteenth at any slug
 * from Phase 7 — which a hand-written route could not serve.
 *
 * `generateStaticParams` prerenders the routes that exist today; anything the
 * CMS adds later is rendered on demand and cached.
 */
type Params = { slug?: string[] };

function pathOf(slug: string[] | undefined): string {
  return slug?.length ? `/${slug.join("/")}` : "/";
}

export function generateStaticParams(): Params[] {
  return routes
    .filter((route) => route.isPage)
    .map((route) => ({
      // The home page is the empty catch-all. An omitted key is enough for a
      // server build, but `output: "export"` rejects a params object that does
      // not name every dynamic segment (D-084), so it is an empty array —
      // which is what an optional catch-all matches `/` with anyway.
      slug: route.path === "/" ? [] : route.path.slice(1).split("/"),
    }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const opts = await readOptions();
  const [page, settings] = await Promise.all([
    content.getPageByPath(pathOf(slug), opts),
    content.getSettings(opts),
  ]);
  // Deciding this here rather than only in the component: metadata runs before
  // the response begins, so the 404 status is set before anything is streamed.
  if (!page) notFound();

  const canonical = page.path;
  const description = page.seo.description || settings.seo.defaultDescription;
  // The fallback chain, bottom rung last (docs/08 section A3): the page's
  // own image, then the site-wide default, then a branded generated card.
  const ogImage =
    page.seo.ogImage ??
    settings.seo.ogImage ??
    ogImageFallbackUrl({ title: page.seo.title, type: "page", version: opts.version });

  return {
    title: page.seo.title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title: page.seo.title,
      description,
      images: [mediaFileUrl(ogImage)],
    },
    ...(page.seo.noIndex || settings.crawl.discourageIndexing
      ? { robots: { index: false, follow: false } }
      : {}),
    ...verificationOf(settings),
  };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const path = pathOf(slug);
  const opts = await readOptions();

  const [page, settings, services, linkIndex, posts, managed, welcome] = await Promise.all([
    content.getPageByPath(path, opts),
    content.getSettings(opts),
    content.listServices(opts),
    content.getLinkIndex(opts),
    content.listPosts({ perPage: 6 }, opts),
    content.getManaged(opts),
    path === "/" ? content.getWelcomePopup(opts) : null,
  ]);

  if (!page) notFound();

  const breadcrumbs = await content.getBreadcrumbs(page.id, opts);

  const ctx: SectionContext = {
    linkIndex,
    settings,
    services,
    posts: posts.items,
    managed,
    currentPageId: page.id,
    breadcrumbs,
  };

  const graph = pageGraph({ page, settings, crumbs: breadcrumbs, base: env.APP_URL });

  return (
    <>
      <JsonLd data={graph} />
      <PageTemplate page={page} ctx={ctx} />
      {welcome ? <WelcomePopup key={welcome.id} popup={welcome} /> : null}
    </>
  );
}
