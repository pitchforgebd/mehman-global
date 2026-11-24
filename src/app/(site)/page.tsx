import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { SectionRenderer } from "@/sections/SectionRenderer";
import { content, readOptions } from "@/content";
import type { SectionContext } from "@/sections/context";

/**
 * Home — docs/03 section 3.1.
 *
 * The page is an ordered list of sections and nothing else, which is what
 * makes it editable section by section once the CMS lands. Content comes from
 * the fixture source today and from the database in Phase 4, behind the same
 * `ContentSource` shape, so this file does not change when that happens.
 *
 * The interior pages and their routing arrive in Phase 3; this reads the home
 * page by path so the one page that exists already goes through the contract
 * rather than importing a fixture directly.
 */
export async function generateMetadata(): Promise<Metadata> {
  const opts = await readOptions();
  const page = await content.getPageByPath("/", opts);
  if (!page) return {};

  return {
    title: page.seo.title,
    description: page.seo.description,
    ...(page.seo.noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function HomePage() {
  const opts = await readOptions();
  const [page, settings, services, linkIndex, posts] = await Promise.all([
    content.getPageByPath("/", opts),
    content.getSettings(opts),
    content.listServices(opts),
    content.getLinkIndex(opts),
    content.listPosts({ perPage: 6 }, opts),
  ]);

  if (!page) notFound();

  const ctx: SectionContext = {
    linkIndex,
    settings,
    services,
    posts: posts.items,
    currentPageId: page.id,
  };

  return <SectionRenderer sections={page.sections} ctx={ctx} />;
}
