import "server-only";

import type { OfferingKind, PrismaClient } from "@/generated/prisma/client";
import type { ManagedContent, ManagedOffering, WelcomePopupContent } from "@/content/contract";
import { readTeamHeading } from "@/content/team";
import { entrySlugs } from "@/lib/entry-slugs";
import { linkValueSchema, type LinkValue } from "@/sections/link";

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

const SIZE = { NORMAL: "normal", WIDE: "wide", LARGE: "large" } as const;

/** Stored buttons, read back; one that no longer parses is left out, not thrown. */
export function readButtons(value: unknown): LinkValue[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const parsed = linkValueSchema.safeParse(entry);
    return parsed.success ? [parsed.data] : [];
  });
}

export async function readManagedContent(db: PrismaClient): Promise<ManagedContent> {
  const order = [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }];

  const [albums, videos, clients, documents, slides, offerings, countries, team, teamHeading] =
    await Promise.all([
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
      // Hidden ones too: an address made from a name depends on every client.
      db.client.findMany({
        orderBy: { createdAt: "asc" },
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
      db.heroSlide.findMany({
        where: { isVisible: true },
        orderBy: order,
        include: { image: { select: { fileName: true } } },
      }),
      // Hidden ones too, to tell a list that is all hidden from an empty one.
      db.offering.findMany({
        orderBy: order,
        include: { image: { select: { fileName: true } } },
      }),
      // Hidden ones too, for the same reason as clients.
      db.country.findMany({
        orderBy: { createdAt: "asc" },
        include: { flag: { select: { fileName: true } }, image: { select: { fileName: true } } },
      }),
      db.teamMember.findMany({
        where: { isVisible: true },
        orderBy: order,
        include: { photo: { select: { fileName: true } } },
      }),
      db.siteSetting.findUnique({ where: { group: "team" }, select: { data: true } }),
    ]);

  const slugs = entrySlugs(clients, "client");
  const countrySlugs = entrySlugs(countries, "country");
  const offeringsOf = (kind: OfferingKind): ManagedOffering[] =>
    offerings
      .filter((row) => row.kind === kind && row.isVisible)
      .map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        ...(row.image ? { image: mediaPath(row.image.fileName) } : {}),
        ...(row.imageAlt ? { imageAlt: row.imageAlt } : {}),
        shortDescription: row.shortDescription,
        ...(row.longDescription ? { longDescription: row.longDescription } : {}),
        showOnHome: row.showOnHome,
        ...(row.seoTitle ? { seoTitle: row.seoTitle } : {}),
        ...(row.seoDescription ? { seoDescription: row.seoDescription } : {}),
        updatedAt: row.updatedAt.toISOString(),
      }));

  const hides = (rows: readonly { readonly isVisible: boolean }[]) =>
    rows.length > 0 && rows.every((row) => !row.isVisible);
  const allHidden = [
    ...(hides(offerings.filter((row) => row.kind === "JOB_CATEGORY"))
      ? (["job-categories"] as const)
      : []),
    ...(hides(offerings.filter((row) => row.kind === "EMPLOYER_SOLUTION"))
      ? (["for-employers"] as const)
      : []),
    ...(hides(countries) ? (["countries"] as const) : []),
  ];

  return {
    allHidden,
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
          size: SIZE[image.size],
          showOnHome: image.showOnHome,
        })),
      })),
    videos: videos.map((video) => ({
      id: video.id,
      title: video.title,
      youtubeId: video.youtubeId,
      ...(video.poster ? { poster: mediaPath(video.poster.fileName) } : {}),
      ...(video.duration ? { duration: video.duration } : {}),
    })),
    clients: clients
      .filter((row) => row.isVisible)
      // Read in creation order for the slugs; a stable sort keeps it as the tie-break.
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((row) => ({
        id: row.id,
        name: row.name,
        ...(row.logo ? { src: mediaPath(row.logo.fileName) } : {}),
        ...(row.websiteUrl ? { websiteUrl: row.websiteUrl } : {}),
        slug: slugs.get(row.id) ?? row.id,
        ...(row.shortDescription ? { shortDescription: row.shortDescription } : {}),
        ...(row.longDescription ? { longDescription: row.longDescription } : {}),
        ...(row.seoTitle ? { seoTitle: row.seoTitle } : {}),
        ...(row.seoDescription ? { seoDescription: row.seoDescription } : {}),
      })),
    heroSlides: slides.map((row) => ({
      id: row.id,
      image: mediaPath(row.image.fileName),
      imageAlt: row.imageAlt,
      title: row.title,
      text: row.text,
      buttons: readButtons(row.buttons),
    })),
    jobCategories: offeringsOf("JOB_CATEGORY"),
    employerSolutions: offeringsOf("EMPLOYER_SOLUTION"),
    countries: countries
      .filter((row) => row.isVisible)
      .sort(
        (a, b) =>
          Number(b.group === "ACTIVE") - Number(a.group === "ACTIVE") || a.sortOrder - b.sortOrder,
      )
      .map((row) => ({
        id: row.id,
        name: row.name,
        slug: countrySlugs.get(row.id) ?? row.id,
        ...(row.isoCode ? { isoCode: row.isoCode } : {}),
        ...(row.flag ? { flag: mediaPath(row.flag.fileName) } : {}),
        group: row.group === "ACTIVE" ? "active" : "more",
        ...(row.cities ? { cities: row.cities } : {}),
        ...(row.work ? { work: row.work } : {}),
        ...(row.image ? { image: mediaPath(row.image.fileName) } : {}),
        ...(row.imageAlt ? { imageAlt: row.imageAlt } : {}),
        ...(row.shortDescription ? { shortDescription: row.shortDescription } : {}),
        ...(row.longDescription ? { longDescription: row.longDescription } : {}),
        ...(row.seoTitle ? { seoTitle: row.seoTitle } : {}),
        ...(row.seoDescription ? { seoDescription: row.seoDescription } : {}),
      })),
    team: team.map((row) => ({
      id: row.id,
      name: row.name,
      designation: row.designation,
      ...(row.photo ? { photo: mediaPath(row.photo.fileName) } : {}),
      photoAlt: row.photoAlt ?? row.name,
      showOnHome: row.showOnHome,
    })),
    teamHeading: readTeamHeading(teamHeading?.data),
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

/** The first popup, in admin order, that is on and inside its dates at `now`. */
export async function readWelcomePopup(
  db: PrismaClient,
  now: Date,
): Promise<WelcomePopupContent | null> {
  const row = await db.welcomePopup.findFirst({
    where: {
      isVisible: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      ],
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      desktop: { select: { fileName: true } },
      mobile: { select: { fileName: true } },
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    desktop: mediaPath(row.desktop.fileName),
    ...(row.mobile ? { mobile: mediaPath(row.mobile.fileName) } : {}),
    alt: row.imageAlt,
    ...(row.link ? { link: row.link } : {}),
    ...(row.endsAt ? { endsAt: row.endsAt.toISOString() } : {}),
  };
}
