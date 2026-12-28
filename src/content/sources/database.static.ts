import type { ContentSource } from "@/content/contract";

/**
 * The database source, as the static export sees it (D-093).
 *
 * `next.config.ts` aliases `@/content/sources/database` to this file when
 * `STATIC_EXPORT=1`, for the same reason it aliases `copyright-year`:
 * `"use cache"` is a compiler directive, so a file containing one fails to
 * build wherever Cache Components is off — and the export turns it off. The
 * real source is imported by `src/content/index.ts`, which both builds share,
 * so it is compiled in the export whether or not anything calls it.
 *
 * Every method throws. A static export is built with `CONTENT_SOURCE=fixtures`
 * and has no database to reach, so reaching one of these is a build
 * misconfiguration, and saying so is more useful than returning empty content
 * that would publish a site with no pages on it.
 */
function unreachable(method: string): never {
  throw new Error(
    `content.${method}() reached the database source in a static export. ` +
      "The export is built with CONTENT_SOURCE=fixtures and has no database; " +
      "this file is a stub (D-093).",
  );
}

export const databaseSource: ContentSource = {
  getManaged: () => unreachable("getManaged"),
  getWelcomePopup: () => unreachable("getWelcomePopup"),
  getSettings: () => unreachable("getSettings"),
  getMenus: () => unreachable("getMenus"),
  getPageByPath: () => unreachable("getPageByPath"),
  listPosts: () => unreachable("listPosts"),
  getPostBySlug: () => unreachable("getPostBySlug"),
  listServices: () => unreachable("listServices"),
  listCategories: () => unreachable("listCategories"),
  listSitemapEntries: () => unreachable("listSitemapEntries"),
  getBreadcrumbs: () => unreachable("getBreadcrumbs"),
  getLinkIndex: () => unreachable("getLinkIndex"),
};
