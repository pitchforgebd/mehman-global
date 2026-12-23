"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import {
  searchCategories,
  searchPosts,
  type CategoryOption,
  type PostOption,
} from "@/server/repositories/link-search";
import { listServicePages, searchPages, type PageOption } from "@/server/repositories/pages";
import { listAlbums } from "@/server/repositories/managed-admin";
import { listMedia, type MediaRow } from "@/server/repositories/media";

/**
 * The three searches behind `LinkValuePicker` — docs/04 section 3.
 *
 * `access: "signed-in"` rather than a specific permission: the picker is
 * reused wherever a `link` field appears, which is a different screen with a
 * different permission each time (a page's sections need `pages:edit`,
 * Phase 7b's menu items will need `menus:manage`), and what this returns is
 * titles and slugs — not something only one of those roles should see. The
 * screen around the picker still checks its own permission before anything
 * here can be reached or saved.
 */
const querySchema = z.strictObject({ q: z.string().trim().max(100).optional() });

const searchPagesAction = createAction<typeof querySchema, PageOption[]>({
  access: "signed-in",
  schema: querySchema,
  handler: async ({ input }) => await searchPages(input.q),
});

export async function searchPagesForLink(input: unknown): Promise<Result<PageOption[]>> {
  return await searchPagesAction(input);
}

const searchPostsAction = createAction<typeof querySchema, PostOption[]>({
  access: "signed-in",
  schema: querySchema,
  handler: async ({ input }) => await searchPosts(input.q),
});

export async function searchPostsForLink(input: unknown): Promise<Result<PostOption[]>> {
  return await searchPostsAction(input);
}

const searchMediaAction = createAction<typeof querySchema, MediaRow[]>({
  access: "signed-in",
  schema: querySchema,
  handler: async ({ input }) => {
    const { rows } = await listMedia({ page: 1, perPage: 8, ...(input.q ? { q: input.q } : {}) });
    return rows;
  },
});

/** Files to link to directly — a document, a logo, anything not an image gallery. */
export async function searchMediaForLink(input: unknown): Promise<Result<MediaRow[]>> {
  return await searchMediaAction(input);
}

const searchCategoriesAction = createAction<typeof querySchema, CategoryOption[]>({
  access: "signed-in",
  schema: querySchema,
  handler: async ({ input }) => await searchCategories(input.q),
});

/** Blog categories, for the `reference: "category"` field type (`blog-feed`). */
export async function searchCategoriesForLink(input: unknown): Promise<Result<CategoryOption[]>> {
  return await searchCategoriesAction(input);
}

export type ServiceOption = { readonly id: string; readonly title: string; readonly slug: string };

const searchServicesAction = createAction<typeof querySchema, ServiceOption[]>({
  access: "signed-in",
  schema: querySchema,
  // Services are pages with `isServicePage: true`, not a table of their own
  // (docs/06 section 1), so there is no `searchServices` in a repository to
  // reuse — `listServicePages` already reads the handful that exist, and
  // filtering that small list in memory is simpler than a second query shape
  // for what is, site-wide, well under a hundred rows.
  handler: async ({ input }) => {
    const rows = await listServicePages();
    const q = input.q?.toLowerCase();
    const matched = q ? rows.filter((row) => row.title.toLowerCase().includes(q)) : rows;
    return matched.slice(0, 20).map((row) => ({ id: row.id, title: row.title, slug: row.slug }));
  },
});

/** Service pages, for the `reference: "service"` field type (`related-services`). */
export async function searchServicesForLink(input: unknown): Promise<Result<ServiceOption[]>> {
  return await searchServicesAction(input);
}

/** One album as the image gallery section's album picker lists it. */
export type AlbumOption = {
  readonly slug: string;
  readonly title: string;
  readonly imageCount: number;
  readonly isVisible: boolean;
};

const noInput = z.strictObject({});

/**
 * The albums behind the image gallery section's picker (D-161). Titles and
 * slugs only, so `signed-in` for the same reason as the searches above.
 */
const listAlbumsAction = createAction<typeof noInput, AlbumOption[]>({
  access: "signed-in",
  schema: noInput,
  handler: async () =>
    (await listAlbums()).map((album) => ({
      slug: album.slug,
      title: album.title,
      imageCount: album.imageCount,
      isVisible: album.isVisible,
    })),
});

export async function listAlbumsForPicker(input: unknown): Promise<Result<AlbumOption[]>> {
  return await listAlbumsAction(input);
}
