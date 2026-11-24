import { menus } from "@/content/fixtures/menus";
import { pageByPath, pages } from "@/content/fixtures/pages";
import { postPathIndex, posts } from "@/content/fixtures/posts";
import { pagePathIndex } from "@/content/fixtures/routes";
import { services } from "@/content/fixtures/services";
import { settings } from "@/content/fixtures/settings";
import type {
  ContentSource,
  Paginated,
  PostQuery,
  PostSummary,
  PublicPost,
  ReadOptions,
} from "@/content/contract";
import type { LinkIndex } from "@/sections/link";

/**
 * The fixture-backed content source — docs/01 section 3.
 *
 * Everything is already in memory and validated at module load, so these
 * methods are async only because the interface is: Phase 4's Prisma source
 * implements the same shape, and the pages calling it do not change.
 *
 * `version` is accepted and ignored here. Fixtures cannot change at runtime, so
 * there is nothing to invalidate; the parameter exists so that call sites are
 * written correctly now rather than retrofitted when the database arrives.
 */
const DEFAULT_PER_PAGE = 9;

function toSummary(post: PublicPost): PostSummary {
  const { body: _body, author: _author, seo: _seo, ...summary } = post;
  return summary;
}

/**
 * Every method returns an already-resolved promise rather than being `async`:
 * there is nothing to await in memory, and the lint rule that catches a
 * pointless `async` is worth keeping on.
 */
export const fixtureSource: ContentSource = {
  getSettings(_opts: ReadOptions) {
    return Promise.resolve(settings);
  },

  getMenus(_opts: ReadOptions) {
    return Promise.resolve(menus);
  },

  getPageByPath(path: string, _opts: ReadOptions) {
    // A missing page is null, never an empty page: an unfinished route should
    // 404 rather than render a blank frame.
    return Promise.resolve(pageByPath.get(path) ?? null);
  },

  listPosts(query: PostQuery, _opts: ReadOptions): Promise<Paginated<PostSummary>> {
    const filtered = query.categoryId
      ? posts.filter((post) => post.categoryId === query.categoryId)
      : posts;

    const perPage = query.perPage ?? DEFAULT_PER_PAGE;
    const page = Math.max(1, query.page ?? 1);
    const start = (page - 1) * perPage;

    return Promise.resolve({
      items: filtered.slice(start, start + perPage).map(toSummary),
      page,
      perPage,
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / perPage)),
    });
  },

  getPostBySlug(slug: string, _opts: ReadOptions) {
    return Promise.resolve(posts.find((post) => post.slug === slug) ?? null);
  },

  listServices(_opts: ReadOptions) {
    return Promise.resolve(services);
  },

  listSitemapEntries(_opts: ReadOptions) {
    return Promise.resolve([
      ...pages
        .filter((page) => page.showInSitemap)
        .map((page) => ({
          path: page.path,
          updatedAt: page.updatedAt,
          changeFrequency: "monthly" as const,
          priority: page.path === "/" ? 1 : 0.7,
        })),
      ...posts.map((post) => ({
        path: `/blog/${post.slug}`,
        updatedAt: post.publishedAt,
        changeFrequency: "yearly" as const,
        priority: 0.5,
      })),
    ]);
  },

  getLinkIndex(_opts: ReadOptions): Promise<LinkIndex> {
    return Promise.resolve({
      // Every route, not only the pages that have content yet: a menu link to
      // a page still being written should resolve to its real path.
      pages: pagePathIndex,
      posts: postPathIndex,
      // Downloadable media arrives with the document gallery; nothing links to
      // a file yet, and an index entry pointing at a file that does not exist
      // would be worse than an empty map.
      files: {},
    });
  },
};
