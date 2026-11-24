import { homeSections } from "@/content/fixtures/home";
import { routes } from "@/content/fixtures/routes";
import type { PublicPage, Seo } from "@/content/contract";
import type { Section } from "@/sections/schemas";

/**
 * The page records — docs/03 section 3.
 *
 * A page is its route entry plus an ordered list of sections and its SEO.
 * Nothing else: the template only decides chrome, the body is always sections,
 * which is what makes every page editable in Phase 7 without a bespoke screen.
 *
 * Pages are added here as their content is written. A route with no entry
 * resolves to null rather than to an empty page, so an unfinished page 404s
 * instead of rendering a blank frame in front of a client.
 */
type PageContent = {
  sections: Section[];
  seo: Seo;
  updatedAt: string;
};

const content: Record<string, PageContent> = {
  home: {
    sections: homeSections,
    seo: {
      title: "Overseas and local recruitment from Bangladesh",
      description:
        "Mehman Global Services recruits, trade-tests and documents workers in Dhaka and mobilises them to employers across the Gulf and Malaysia. Government licence RL-2337.",
      noIndex: false,
    },
    updatedAt: "2026-11-25",
  },
};

export const pages: PublicPage[] = routes
  .filter((route) => route.isPage && content[route.id])
  .map((route) => {
    const page = content[route.id]!;
    return {
      id: route.id,
      path: route.path,
      title: route.title,
      template: route.template,
      ...(route.parentId ? { parentId: route.parentId } : {}),
      sections: page.sections,
      seo: page.seo,
      updatedAt: page.updatedAt,
      showInSitemap: route.showInSitemap,
    };
  });

export const pageByPath = new Map(pages.map((page) => [page.path, page]));
export const pageById = new Map(pages.map((page) => [page.id, page]));
