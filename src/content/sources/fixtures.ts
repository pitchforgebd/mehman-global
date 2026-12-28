import { menus } from "@/content/fixtures/menus";
import { pageByPath, pages } from "@/content/fixtures/pages";
import { categories, postPathIndex, posts } from "@/content/fixtures/posts";
import { pagePathIndex, routeById } from "@/content/fixtures/routes";
import { services } from "@/content/fixtures/services";
import { settings } from "@/content/fixtures/settings";
import { EMPTY_MANAGED } from "@/content/contract";
import type {
  Category,
  ContentSource,
  Crumb,
  ManagedContent,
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

  listCategories(_opts: ReadOptions): Promise<Category[]> {
    // Only categories that actually have posts: an empty filter chip is a
    // promise of content that is not there.
    return Promise.resolve(
      categories
        .map((category) => ({
          ...category,
          count: posts.filter((post) => post.categoryId === category.id).length,
        }))
        .filter((category) => category.count > 0),
    );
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
      {
        path: "/blog",
        updatedAt: posts[0]?.publishedAt ?? "2026-01-01",
        changeFrequency: "weekly" as const,
        priority: 0.6,
      },
      ...categories
        .filter((category) => posts.some((post) => post.categoryId === category.id))
        .map((category) => ({
          path: `/blog/category/${category.slug}`,
          updatedAt: posts[0]?.publishedAt ?? "2026-01-01",
          changeFrequency: "monthly" as const,
          priority: 0.4,
        })),
      ...posts.map((post) => ({
        path: `/blog/${post.slug}`,
        updatedAt: post.publishedAt,
        changeFrequency: "yearly" as const,
        priority: 0.5,
        ...(post.cover ? { images: [post.cover] } : {}),
      })),
    ]);
  },

  /**
   * Fixtures have no dashboard to manage: their sections carry their own
   * images, videos and logos (`source: "manual"`), so there is nothing here.
   * A `source: "dashboard"` section on a fixtures build renders empty.
   */
  getWelcomePopup(_opts: ReadOptions) {
    return Promise.resolve(null);
  },

  getManaged(_opts: ReadOptions): Promise<ManagedContent> {
    return Promise.resolve(EMPTY_MANAGED);
  },

  getBreadcrumbs(pageId: string, _opts: ReadOptions): Promise<Crumb[]> {
    const trail: Crumb[] = [];

    // Walk up to the root, with a depth cap: a parent cycle introduced in the
    // CMS would otherwise hang the render rather than show a short trail.
    for (let id: string | undefined = pageId, depth = 0; id && depth < 6; depth++) {
      const route = routeById.get(id);
      if (!route) break;
      trail.unshift({ label: route.title, href: route.path });
      id = route.parentId;
    }

    const home = routeById.get("home");
    if (home && trail[0]?.href !== home.path) {
      trail.unshift({ label: home.title, href: home.path });
    }

    // The page itself is not a link: it is where the visitor already is.
    const last = trail[trail.length - 1];
    if (last) delete last.href;

    return Promise.resolve(trail.length > 1 ? trail : []);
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
      phone: settings.contact.phone,
    });
  },
};
