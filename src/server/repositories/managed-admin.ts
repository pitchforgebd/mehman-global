import "server-only";

import { db } from "@/server/db";
import { mediaSrc } from "@/server/services/media";

/**
 * What the Gallery, Videos, Clients and Company documents admin screens read.
 *
 * Unlike `managed-public.ts` these include hidden rows, because the screen is
 * where they are shown again. Uncached and per-request, like every admin list
 * (docs/15 section 2). Rows carry a media `src` rather than a Prisma object so
 * a client component can take them as props.
 */
const ORDER = [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }];

export type AlbumRow = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly isVisible: boolean;
  readonly imageCount: number;
  /** The first image, as the album's tile. */
  readonly coverSrc: string | null;
};

export async function listAlbums(): Promise<AlbumRow[]> {
  const rows = await db.galleryAlbum.findMany({
    orderBy: ORDER,
    include: {
      _count: { select: { images: true } },
      images: { orderBy: ORDER, take: 1, include: { media: { select: { fileName: true } } } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    isVisible: row.isVisible,
    imageCount: row._count.images,
    coverSrc: row.images[0] ? mediaSrc(row.images[0].media.fileName) : null,
  }));
}

export type GalleryImageRow = {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly caption: string | null;
  readonly isVisible: boolean;
};

export type AlbumDetail = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly isVisible: boolean;
  readonly images: readonly GalleryImageRow[];
};

export async function getAlbum(id: string): Promise<AlbumDetail | null> {
  const row = await db.galleryAlbum.findUnique({
    where: { id },
    include: { images: { orderBy: ORDER, include: { media: { select: { fileName: true } } } } },
  });
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    isVisible: row.isVisible,
    images: row.images.map((image) => ({
      id: image.id,
      src: mediaSrc(image.media.fileName),
      alt: image.alt,
      caption: image.caption,
      isVisible: image.isVisible,
    })),
  };
}

export type VideoRow = {
  readonly id: string;
  readonly title: string;
  readonly youtubeId: string;
  readonly posterMediaId: string | null;
  readonly posterSrc: string | null;
  readonly duration: string | null;
  readonly isVisible: boolean;
};

export async function listVideos(): Promise<VideoRow[]> {
  const rows = await db.video.findMany({
    orderBy: ORDER,
    include: { poster: { select: { fileName: true } } },
  });
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    youtubeId: row.youtubeId,
    posterMediaId: row.posterMediaId,
    posterSrc: row.poster ? mediaSrc(row.poster.fileName) : null,
    duration: row.duration,
    isVisible: row.isVisible,
  }));
}

export type ClientRow = {
  readonly id: string;
  readonly name: string;
  readonly logoMediaId: string | null;
  readonly logoSrc: string | null;
  readonly websiteUrl: string | null;
  readonly isVisible: boolean;
};

export async function listClients(): Promise<ClientRow[]> {
  const rows = await db.client.findMany({
    orderBy: ORDER,
    include: { logo: { select: { fileName: true } } },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    logoMediaId: row.logoMediaId,
    logoSrc: row.logo ? mediaSrc(row.logo.fileName) : null,
    websiteUrl: row.websiteUrl,
    isVisible: row.isVisible,
  }));
}

export type CompanyDocumentRow = {
  readonly id: string;
  readonly groupName: string;
  readonly title: string;
  readonly issuer: string | null;
  readonly number: string | null;
  readonly year: string | null;
  readonly note: string | null;
  readonly pdfMediaId: string | null;
  readonly pdfName: string | null;
  readonly isVisible: boolean;
  readonly pages: readonly {
    readonly mediaId: string;
    readonly src: string;
    readonly alt: string;
  }[];
};

export async function listCompanyDocuments(): Promise<CompanyDocumentRow[]> {
  const rows = await db.companyDocument.findMany({
    orderBy: [{ groupName: "asc" }, ...ORDER],
    include: {
      pdf: { select: { originalName: true } },
      pages: { orderBy: { sortOrder: "asc" }, include: { media: { select: { fileName: true } } } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    groupName: row.groupName,
    title: row.title,
    issuer: row.issuer,
    number: row.number,
    year: row.year,
    note: row.note,
    pdfMediaId: row.pdfMediaId,
    pdfName: row.pdf?.originalName ?? null,
    isVisible: row.isVisible,
    pages: row.pages.map((page) => ({
      mediaId: page.mediaId,
      src: mediaSrc(page.media.fileName),
      alt: page.alt,
    })),
  }));
}

/* ── where it shows ──────────────────────────────────────────────────────── */

export type ShownOnPage = {
  readonly id: string;
  readonly title: string;
  readonly path: string;
};

const SECTION_FOR = {
  gallery: "image-gallery",
  videos: "video-gallery",
  clients: "logo-wall",
  documents: "document-gallery",
} as const;

export type ManagedKind = keyof typeof SECTION_FOR;

/**
 * The published pages whose sections read this screen.
 *
 * A screen only fills the website through a section set to it, and an editor
 * adding a photograph has no way to tell whether any page is doing that. The
 * answer is shown above each list so "I added it and nothing appeared" is
 * explained on the screen where it happens. The logo wall is the one section
 * that reads Clients unless told otherwise (D-156 amendment).
 */
export async function pagesShowing(kind: ManagedKind): Promise<ShownOnPage[]> {
  const rows = await db.pageSection.findMany({
    where: { type: SECTION_FOR[kind], isVisible: true, page: { status: "PUBLISHED" } },
    select: {
      data: true,
      page: { select: { id: true, title: true, slug: true } },
    },
    orderBy: { page: { title: "asc" } },
  });

  const seen = new Set<string>();
  const pages: ShownOnPage[] = [];
  for (const row of rows) {
    const source = (row.data as { source?: unknown } | null)?.source;
    const reads = kind === "clients" ? source !== "manual" : source === "dashboard";
    if (!reads || seen.has(row.page.id)) continue;
    seen.add(row.page.id);
    pages.push({
      id: row.page.id,
      title: row.page.title,
      path: row.page.slug === "" ? "/" : `/${row.page.slug}`,
    });
  }
  return pages;
}
