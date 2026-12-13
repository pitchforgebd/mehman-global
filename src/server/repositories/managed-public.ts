import "server-only";

import type { PrismaClient } from "@/generated/prisma/client";
import type { ManagedContent } from "@/content/contract";

/**
 * The public view of the Gallery, Videos, Clients and Company documents
 * screens — one read, no cache directive.
 *
 * Two callers, deliberately: the cached public loader (`loadManaged` in
 * `src/content/sources/database.ts`, which wraps this in `"use cache"`) and the
 * admin's draft preview, which must see a change the moment it is saved rather
 * than after the next version bump. The mapping lives once, here, so the two
 * cannot drift.
 *
 * Hidden rows and hidden albums are filtered in the query, so nothing the
 * admin turned off can reach a section. An album with no visible image, and a
 * document with no page, are dropped: they would render as an empty heading.
 */

/** `Media.fileName` is a base path for a raster and a real file for SVG/PDF; `/media/` serves both. */
function mediaPath(fileName: string): string {
  return `/media/${fileName}`;
}

export async function readManagedContent(db: PrismaClient): Promise<ManagedContent> {
  const order = [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }];

  const [albums, videos, clients, documents] = await Promise.all([
    db.galleryAlbum.findMany({
      where: { isVisible: true },
      orderBy: order,
      include: {
        images: {
          where: { isVisible: true },
          orderBy: order,
          include: { media: { select: { fileName: true } } },
        },
      },
    }),
    db.video.findMany({
      where: { isVisible: true },
      orderBy: order,
      include: { poster: { select: { fileName: true } } },
    }),
    db.client.findMany({
      where: { isVisible: true },
      orderBy: order,
      include: { logo: { select: { fileName: true } } },
    }),
    db.companyDocument.findMany({
      where: { isVisible: true },
      orderBy: [{ groupName: "asc" }, ...order],
      include: {
        pdf: { select: { fileName: true } },
        pages: {
          orderBy: { sortOrder: "asc" },
          include: { media: { select: { fileName: true } } },
        },
      },
    }),
  ]);

  return {
    albums: albums
      .filter((album) => album.images.length > 0)
      .map((album) => ({
        id: album.id,
        title: album.title,
        slug: album.slug,
        images: album.images.map((image) => ({
          id: image.id,
          src: mediaPath(image.media.fileName),
          alt: image.alt,
          ...(image.caption ? { caption: image.caption } : {}),
        })),
      })),
    videos: videos.map((video) => ({
      id: video.id,
      title: video.title,
      youtubeId: video.youtubeId,
      ...(video.poster ? { poster: mediaPath(video.poster.fileName) } : {}),
      ...(video.duration ? { duration: video.duration } : {}),
    })),
    clients: clients.map((row) => ({
      id: row.id,
      name: row.name,
      ...(row.logo ? { src: mediaPath(row.logo.fileName) } : {}),
      ...(row.websiteUrl ? { websiteUrl: row.websiteUrl } : {}),
    })),
    documents: documents
      .filter((doc) => doc.pages.length > 0)
      .map((doc) => ({
        id: doc.id,
        groupName: doc.groupName,
        title: doc.title,
        ...(doc.issuer ? { issuer: doc.issuer } : {}),
        ...(doc.number ? { number: doc.number } : {}),
        ...(doc.year ? { year: doc.year } : {}),
        ...(doc.note ? { note: doc.note } : {}),
        pages: doc.pages.map((page) => ({ src: mediaPath(page.media.fileName), alt: page.alt })),
        ...(doc.pdf ? { pdf: mediaPath(doc.pdf.fileName) } : {}),
      })),
  };
}
