"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { searchPosts, type PostOption } from "@/server/repositories/link-search";
import { searchPages, type PageOption } from "@/server/repositories/pages";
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
