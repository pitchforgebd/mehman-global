import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { slugify } from "@/lib/slug";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { mediaProblem, nextPosition, sameMembers } from "@/server/services/managed-shared";

/**
 * The Gallery screen's writes — albums and the images in them.
 *
 * Every write ends in `publishContent(["managed"])`, which is what makes the
 * public `source: "dashboard"` gallery sections show the change.
 */

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title) || "album";
  for (let attempt = 1; attempt < 50; attempt += 1) {
    const slug = attempt === 1 ? base : `${base}-${attempt}`;
    const taken = await db.galleryAlbum.findUnique({ where: { slug }, select: { id: true } });
    if (!taken) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function createAlbum(title: string): Promise<Result<{ id: string; slug: string }>> {
  const count = nextPosition(await db.galleryAlbum.aggregate({ _max: { sortOrder: true } }));
  const row = await db.galleryAlbum.create({
    data: { title, slug: await uniqueSlug(title), sortOrder: count },
    select: { id: true, slug: true },
  });
  await publishContent(["managed"]);
  return ok(row);
}

export async function updateAlbum(
  id: string,
  input: { title: string; isVisible: boolean },
): Promise<Result<{ id: string }>> {
  const exists = await db.galleryAlbum.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return fail("That album no longer exists.");
  // The slug is not regenerated: pages may name it in `album`.
  await db.galleryAlbum.update({ where: { id }, data: input });
  await publishContent(["managed"]);
  return ok({ id });
}

export async function deleteAlbum(id: string): Promise<Result<{ id: string; title: string }>> {
  const row = await db.galleryAlbum.findUnique({ where: { id }, select: { title: true } });
  if (!row) return fail("That album no longer exists.");
  await db.galleryAlbum.delete({ where: { id } });
  await publishContent(["managed"]);
  return ok({ id, title: row.title });
}

export async function reorderAlbums(ids: readonly string[]): Promise<Result<{ count: number }>> {
  const existing = await db.galleryAlbum.findMany({ select: { id: true } });
  if (
    !sameMembers(
      ids,
      existing.map((row) => row.id),
    )
  ) {
    return fail("The list changed while you were editing it. Reload and try again.");
  }
  await db.$transaction(
    ids.map((id, index) => db.galleryAlbum.update({ where: { id }, data: { sortOrder: index } })),
  );
  await publishContent(["managed"]);
  return ok({ count: ids.length });
}

export type NewGalleryImage = { readonly mediaId: string; readonly alt: string };

export async function addImages(
  albumId: string,
  items: readonly NewGalleryImage[],
): Promise<Result<{ added: number }>> {
  const album = await db.galleryAlbum.findUnique({ where: { id: albumId }, select: { id: true } });
  if (!album) return fail("That album no longer exists.");

  const problem = await mediaProblem(
    items.map((item) => item.mediaId),
    ["IMAGE"],
    "image",
  );
  if (problem) return fail(problem);

  const start = nextPosition(
    await db.galleryImage.aggregate({ where: { albumId }, _max: { sortOrder: true } }),
  );
  await db.galleryImage.createMany({
    data: items.map((item, index) => ({
      albumId,
      mediaId: item.mediaId,
      alt: item.alt,
      sortOrder: start + index,
    })),
  });
  await publishContent(["managed"]);
  return ok({ added: items.length });
}

export async function updateImage(
  id: string,
  input: {
    alt: string;
    caption: string | null;
    size: "NORMAL" | "WIDE" | "LARGE";
    showOnHome: boolean;
    isVisible: boolean;
  },
): Promise<Result<{ id: string }>> {
  const exists = await db.galleryImage.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return fail("That image no longer exists.");
  await db.galleryImage.update({ where: { id }, data: input });
  await publishContent(["managed"]);
  return ok({ id });
}

export async function deleteImage(id: string): Promise<Result<{ id: string; albumId: string }>> {
  const row = await db.galleryImage.findUnique({ where: { id }, select: { albumId: true } });
  if (!row) return fail("That image no longer exists.");
  await db.galleryImage.delete({ where: { id } });
  await publishContent(["managed"]);
  return ok({ id, albumId: row.albumId });
}

export async function reorderImages(
  albumId: string,
  ids: readonly string[],
): Promise<Result<{ count: number }>> {
  const existing = await db.galleryImage.findMany({ where: { albumId }, select: { id: true } });
  if (
    !sameMembers(
      ids,
      existing.map((row) => row.id),
    )
  ) {
    return fail("The album changed while you were editing it. Reload and try again.");
  }
  await db.$transaction(
    ids.map((id, index) => db.galleryImage.update({ where: { id }, data: { sortOrder: index } })),
  );
  await publishContent(["managed"]);
  return ok({ count: ids.length });
}
