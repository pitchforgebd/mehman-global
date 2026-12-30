import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { imageSize } from "image-size";

import { docUsesMedia } from "@/lib/rich-doc";
import { fail, ok, type Result } from "@/lib/result";
import { publishContent } from "@/server/cache/publish";
import { datePrefix, deleteStored, writeStored } from "@/server/storage/files";
import { db } from "@/server/db";
import type { MediaKind } from "@/generated/prisma/client";

/**
 * What happens to an upload after the browser has resized it — docs/11
 * sections 1, 2, 3 and 7.
 *
 * Every byte here arrived from a client, so nothing it said about itself is
 * believed: the format is read from the first bytes of the body, the
 * dimensions are measured with `image-size` and compared against what was
 * declared, and the caps are applied to what was actually received. The
 * obvious alternative — trusting the `type` and `width` the uploader sent,
 * since only signed-in staff can reach this — is how an admin account with a
 * stolen session turns into an arbitrary file write: the same form that stores
 * a `.webp` would store a `.php` under the document root, and the serving
 * route's extension whitelist is the *second* line of that defence, not the
 * first (docs/07 section 5).
 *
 * There is no decode step. Resizing happens in the admin's browser
 * (`src/lib/image-pipeline.ts`) precisely so no native image library ships to
 * the host, which CLAUDE.md non-negotiable 3 forbids. `image-size` reads
 * headers only and is pure TypeScript, so it is not one.
 */

/* ── the caps, docs/11 section 7 ────────────────────────────────────────── */

/** Image before the client resizes it. The client enforces it too, for the message. */
export const SOURCE_MAX_BYTES = 8 * 1024 * 1024;

/** 8000 × 8000 — past that a browser tab runs out of memory before we do. */
export const SOURCE_MAX_DIMENSION = 8000;

/** A stored variant, docs/11 section 7. The ladder tops out at 1920; this is the hard stop. */
export const VARIANT_MAX_WIDTH = 2560;

export const PDF_MAX_BYTES = 10 * 1024 * 1024;

/** An SVG is a document, not a picture, and 512 KB of one is already unusual. */
export const SVG_MAX_BYTES = 512 * 1024;

/* ── what the body actually is ──────────────────────────────────────────── */

export type DetectedFormat = "webp" | "jpeg" | "png" | "pdf";

/**
 * The format, from the first bytes — docs/11 section 2 step 4.
 *
 * A magic-byte check rather than the `Content-Type` the browser attached,
 * because that header is whatever the client chose to send. The four formats
 * are the ones the media folder is allowed to hold; an SVG is text and is
 * checked by `svgRejection` instead.
 */
export function detectFormat(bytes: Uint8Array): DetectedFormat | null {
  const at = (index: number): number => bytes[index] ?? -1;

  // RIFF....WEBP — the four size bytes in the middle are not part of the tag.
  if (
    bytes.length >= 12 &&
    at(0) === 0x52 &&
    at(1) === 0x49 &&
    at(2) === 0x46 &&
    at(3) === 0x46 &&
    at(8) === 0x57 &&
    at(9) === 0x45 &&
    at(10) === 0x42 &&
    at(11) === 0x50
  ) {
    return "webp";
  }

  if (bytes.length >= 3 && at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "jpeg";

  if (
    bytes.length >= 8 &&
    at(0) === 0x89 &&
    at(1) === 0x50 &&
    at(2) === 0x4e &&
    at(3) === 0x47 &&
    at(4) === 0x0d &&
    at(5) === 0x0a &&
    at(6) === 0x1a &&
    at(7) === 0x0a
  ) {
    return "png";
  }

  if (bytes.length >= 4 && at(0) === 0x25 && at(1) === 0x50 && at(2) === 0x44 && at(3) === 0x46) {
    return "pdf";
  }

  return null;
}

const MIME_FOR: Record<DetectedFormat, string> = {
  webp: "image/webp",
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
};

const EXTENSION_FOR: Record<DetectedFormat, string> = {
  webp: "webp",
  jpeg: "jpg",
  png: "png",
  pdf: "pdf",
};

/**
 * Why this SVG is refused, or null if it is not — docs/11 section 3.
 *
 * A deny list, which is normally the wrong shape for a security check, and is
 * the right one here for a reason worth stating: the alternative is a full SVG
 * parser and a tag whitelist, which is a dependency and a second XML
 * implementation to keep in step with the browser's. The serving route is what
 * actually contains an SVG — it is sent with `Content-Security-Policy:
 * sandbox; default-src 'none'`, so even a script that got past this cannot
 * reach the session cookie (docs/07 section 8). These five patterns are the
 * ones that would otherwise be stored at all, and refusing the upload is a
 * clearer answer to the editor than a file that renders blank.
 *
 * Checked with the comments and entities left in, deliberately: an attribute
 * hidden inside `<!-- -->` is still an attribute to some parsers, and
 * normalising first would be writing that parser.
 */
export function svgRejection(source: string): string | null {
  const text = source.toLowerCase();

  if (text.includes("<script")) return "it contains a <script> element";
  // `on*=` with any whitespace or quoting between the name and the value.
  if (/\son[a-z]+\s*=/.test(text)) return "it contains an inline event handler";
  // Entities are how `javascript&#58;` gets past a plain substring check.
  if (/javascript\s*(:|&#0*58)/.test(text)) return "it contains a javascript: URL";
  if (text.includes("<foreignobject")) return "it contains a <foreignObject> element";
  if (/(xlink:href|href)\s*=\s*["']?\s*(https?:)?\/\//.test(text)) {
    return "it references a file on another server";
  }

  return null;
}

/* ── where the file goes, docs/11 section 1 ─────────────────────────────── */

/**
 * `<yyyy>/<mm>/<id>-<slug>` — the stored name, without a width or extension.
 *
 * The uploader's own file name is reduced to a slug and kept only as a hint:
 * it is in the URL so a human can tell two files apart in a list, and the
 * random id in front of it is what makes the name unique and unguessable.
 * Using the uploader's name directly would mean two people with a `logo.png`
 * overwrite each other, and the serving route caches for a year on the
 * strength of a filename being content-unique.
 */
export function mediaBasePath(id: string, slug: string, now: Date = new Date()): string {
  return `${datePrefix(now)}/${id}-${slug}`;
}

/** `2026/11/<id>-<slug>-768.webp`, the per-width file. */
export function variantPath(basePath: string, width: number, extension: string): string {
  return `${basePath}-${width}.${extension}`;
}

/** The URL the site renders. `next.config.ts` rewrites `/media/*` to the route. */
export function mediaSrc(fileName: string): string {
  return `/media/${fileName}`;
}

/**
 * The uploader's file name, reduced to something safe to put in a path.
 *
 * Not `slugify` from `src/lib/slug.ts`: that one is for headings and keeps 60
 * characters, and this has to leave room inside `fileName`'s VarChar(191) for
 * the date prefix, the id, a width and an extension.
 */
export function fileSlug(originalName: string): string {
  const withoutExtension = originalName.replace(/\.[a-z0-9]{1,8}$/i, "");
  const slug = withoutExtension
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
  return slug || "file";
}

/**
 * The stored id, which is also part of every filename.
 *
 * Sixteen lowercase alphanumerics, generated here rather than left to Prisma's
 * `cuid()` default, because the files are written before the row exists and
 * their names contain the id. The alphabet is restricted to what is
 * unambiguous in a URL and a filename on a case-insensitive filesystem; the
 * modulo bias across 36 symbols is irrelevant to a name whose only job is to
 * be unique.
 */
function newMediaId(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from(randomBytes(16), (byte) => alphabet[byte % alphabet.length]).join("");
}

function sha256(parts: readonly Uint8Array[]): string {
  const hash = createHash("sha256");
  for (const part of parts) hash.update(part);
  return hash.digest("hex");
}

/* ── the rows these produce ─────────────────────────────────────────────── */

/**
 * One stored width, as the `variants` JSON column holds it.
 *
 * `file` is the path relative to `STORAGE_DIR/media`, not a bare basename, so
 * a reader never has to recombine it with the date prefix and get that wrong.
 */
export type MediaVariant = {
  readonly w: number;
  readonly h: number;
  readonly file: string;
  readonly bytes: number;
};

export type StoredMedia = {
  readonly id: string;
  readonly kind: MediaKind;
  readonly src: string;
  readonly width: number | null;
  readonly height: number | null;
  readonly variants: readonly MediaVariant[];
  readonly blurDataUrl: string | null;
  readonly alt: string | null;
  /** True when the checksum matched an upload that already existed. */
  readonly reused: boolean;
};

export type VariantUpload = {
  readonly width: number;
  readonly height: number;
  readonly bytes: Uint8Array;
};

export type UploadImageInput = {
  readonly originalName: string;
  /** Size of the file the admin chose, before the browser resized it. */
  readonly sourceBytes: number;
  /** The decoded dimensions of the original, from the pipeline. */
  readonly width: number;
  readonly height: number;
  readonly variants: readonly VariantUpload[];
  readonly blurDataUrl?: string | undefined;
  readonly alt?: string | undefined;
  readonly caption?: string | undefined;
  readonly folder?: string | undefined;
  readonly uploadedById: string | null;
};

/**
 * Store the variants the browser produced — docs/11 section 2 steps 4 and 5.
 *
 * The order matters. Everything is validated before anything is written, and
 * the row is created last: a half-written set of variants with no row is an
 * orphan nobody can find, and a row whose files were never written is a broken
 * image on the public site.
 */
export async function uploadImage(input: UploadImageInput): Promise<Result<StoredMedia>> {
  if (input.variants.length === 0) {
    return fail("That file produced no image to store. Try a different file.");
  }
  if (input.sourceBytes > SOURCE_MAX_BYTES) {
    return fail(`Images must be ${megabytes(SOURCE_MAX_BYTES)} or smaller before resizing.`);
  }
  if (input.width > SOURCE_MAX_DIMENSION || input.height > SOURCE_MAX_DIMENSION) {
    return fail(
      `Images must be no more than ${SOURCE_MAX_DIMENSION} pixels on either side. ` +
        `That one is ${input.width} × ${input.height}.`,
    );
  }

  // One format for the whole set: the loader builds `<base>-<w>.<ext>` from a
  // single extension, so a set that mixed WebP and JPEG would be unservable.
  let format: DetectedFormat | null = null;
  let storedBytes = 0;

  for (const variant of input.variants) {
    const detected = detectFormat(variant.bytes);
    if (detected !== "webp" && detected !== "jpeg") {
      return fail("One of the resized images was not a WebP or JPEG. Reload the page and retry.");
    }
    format ??= detected;
    if (detected !== format) {
      return fail("The resized images were not all the same format. Reload the page and retry.");
    }

    if (variant.width > VARIANT_MAX_WIDTH) {
      return fail(`Stored images may be at most ${VARIANT_MAX_WIDTH} pixels wide.`);
    }

    // Measured, not trusted. The declared width is what goes in the filename
    // and in `variants`, so a lie here would make the loader pick a file whose
    // contents are a different size and the layout would jump.
    let measured: { width?: number; height?: number };
    try {
      measured = imageSize(variant.bytes);
    } catch {
      return fail("One of the resized images could not be read. Reload the page and retry.");
    }
    if (measured.width !== variant.width || measured.height !== variant.height) {
      return fail(
        `A resized image is ${measured.width} × ${measured.height} but was declared as ` +
          `${variant.width} × ${variant.height}.`,
      );
    }

    storedBytes += variant.bytes.byteLength;
  }

  if (storedBytes > SOURCE_MAX_BYTES) {
    return fail(`The resized set came to more than ${megabytes(SOURCE_MAX_BYTES)}.`);
  }
  if (!format) return fail("That file produced no image to store. Try a different file.");

  // Smallest first, so the checksum does not depend on the order the browser
  // happened to send them in.
  const ordered = [...input.variants].sort((left, right) => left.width - right.width);
  const checksum = sha256(ordered.map((variant) => variant.bytes));

  /**
   * An identical upload reuses the row — docs/11 section 2 step 5.
   *
   * Hashed over the *stored variants*, not the file the admin chose, because
   * the server never receives that file and a checksum the client computed
   * could be made to point at somebody else's image. The cost of that choice
   * is that the same photograph resized by two different browsers deduplicates
   * as two rows; the benefit is that a match can only ever be the same bytes.
   */
  const existing = await db.media.findFirst({
    where: { checksum },
    select: {
      id: true,
      kind: true,
      fileName: true,
      width: true,
      height: true,
      variants: true,
      blurDataUrl: true,
      alt: true,
    },
  });
  if (existing) {
    return ok({
      id: existing.id,
      kind: existing.kind,
      src: mediaSrc(existing.fileName),
      width: existing.width,
      height: existing.height,
      variants: readVariants(existing.variants),
      blurDataUrl: existing.blurDataUrl,
      alt: existing.alt,
      reused: true,
    });
  }

  const id = newMediaId();
  const basePath = mediaBasePath(id, fileSlug(input.originalName));
  const extension = EXTENSION_FOR[format];

  const variants: MediaVariant[] = [];
  for (const variant of ordered) {
    const file = variantPath(basePath, variant.width, extension);
    await writeStored("media", file, variant.bytes);
    variants.push({
      w: variant.width,
      h: variant.height,
      file,
      bytes: variant.bytes.byteLength,
    });
  }

  const row = await db.media.create({
    data: {
      id,
      kind: "IMAGE",
      // The base path, with no width and no extension: the loader appends
      // those. There is no separate path column, so this field carries both
      // the folder and the name (docs/11 section 1).
      fileName: basePath,
      originalName: input.originalName.slice(0, 191),
      mime: MIME_FOR[format],
      sizeBytes: storedBytes,
      width: input.width,
      height: input.height,
      variants,
      ...(input.blurDataUrl ? { blurDataUrl: input.blurDataUrl } : {}),
      ...(input.alt ? { alt: input.alt.slice(0, 200) } : {}),
      ...(input.caption ? { caption: input.caption.slice(0, 300) } : {}),
      ...(input.folder ? { folder: input.folder } : {}),
      checksum,
      ...(input.uploadedById ? { uploadedById: input.uploadedById } : {}),
    },
    select: { id: true, fileName: true, alt: true },
  });

  await publishContent(["media"]);

  return ok({
    id: row.id,
    kind: "IMAGE",
    src: mediaSrc(row.fileName),
    width: input.width,
    height: input.height,
    variants,
    blurDataUrl: input.blurDataUrl ?? null,
    alt: row.alt,
    reused: false,
  });
}

export type UploadFileInput = {
  readonly originalName: string;
  readonly bytes: Uint8Array;
  readonly alt?: string | undefined;
  readonly caption?: string | undefined;
  readonly folder?: string | undefined;
  readonly uploadedById: string | null;
};

/**
 * Store an SVG — docs/11 section 3.
 *
 * The permission (`media:upload_svg`) is enforced by the action, not here. The
 * content checks are enforced here, because a service that is safe only when
 * its caller remembered something is not safe.
 */
export async function uploadSvg(input: UploadFileInput): Promise<Result<StoredMedia>> {
  if (input.bytes.byteLength > SVG_MAX_BYTES) {
    return fail(`SVG files must be ${megabytes(SVG_MAX_BYTES)} or smaller.`);
  }

  const source = new TextDecoder("utf-8", { fatal: false }).decode(input.bytes);
  if (!source.toLowerCase().includes("<svg")) {
    return fail("That file does not contain an <svg> element.");
  }

  const rejection = svgRejection(source);
  if (rejection) return fail(`That SVG was refused because ${rejection}.`);

  return await storeSingleFile(input, "SVG", "image/svg+xml", "svg");
}

/** Store a PDF as-is — docs/11 section 2, company profiles and certificates. */
export async function uploadDocument(input: UploadFileInput): Promise<Result<StoredMedia>> {
  if (input.bytes.byteLength > PDF_MAX_BYTES) {
    return fail(`PDF files must be ${megabytes(PDF_MAX_BYTES)} or smaller.`);
  }
  if (detectFormat(input.bytes) !== "pdf") {
    return fail("That file is not a PDF.");
  }

  return await storeSingleFile(input, "DOCUMENT", MIME_FOR.pdf, EXTENSION_FOR.pdf);
}

async function storeSingleFile(
  input: UploadFileInput,
  kind: MediaKind,
  mime: string,
  extension: string,
): Promise<Result<StoredMedia>> {
  const checksum = sha256([input.bytes]);

  const existing = await db.media.findFirst({
    where: { checksum },
    select: { id: true, kind: true, fileName: true, alt: true },
  });
  if (existing) {
    return ok({
      id: existing.id,
      kind: existing.kind,
      src: mediaSrc(existing.fileName),
      width: null,
      height: null,
      variants: [],
      blurDataUrl: null,
      alt: existing.alt,
      reused: true,
    });
  }

  const id = newMediaId();
  // With the extension, unlike an image: there is one file and no width, so
  // the stored name is the whole name.
  const fileName = `${mediaBasePath(id, fileSlug(input.originalName))}.${extension}`;
  await writeStored("media", fileName, input.bytes);

  const row = await db.media.create({
    data: {
      id,
      kind,
      fileName,
      originalName: input.originalName.slice(0, 191),
      mime,
      sizeBytes: input.bytes.byteLength,
      ...(input.alt ? { alt: input.alt.slice(0, 200) } : {}),
      ...(input.caption ? { caption: input.caption.slice(0, 300) } : {}),
      ...(input.folder ? { folder: input.folder } : {}),
      checksum,
      ...(input.uploadedById ? { uploadedById: input.uploadedById } : {}),
    },
    select: { id: true, fileName: true, alt: true },
  });

  await publishContent(["media"]);

  return ok({
    id: row.id,
    kind,
    src: mediaSrc(row.fileName),
    width: null,
    height: null,
    variants: [],
    blurDataUrl: null,
    alt: row.alt,
    reused: false,
  });
}

/* ── editing and removing ───────────────────────────────────────────────── */

export type MediaMetaInput = {
  readonly id: string;
  readonly alt?: string | undefined;
  readonly caption?: string | undefined;
  readonly folder?: string | undefined;
};

/**
 * Alt, caption and folder — the three fields an editor owns.
 *
 * Nothing about the file itself can be changed here. Replacing a file while
 * keeping the id (docs/11 section 5) would invalidate a URL the serving route
 * has told browsers to cache for a year, so it needs its own handling and is
 * deferred to Phase 6.5.
 *
 * An empty string clears the field rather than being ignored: an editor who
 * deletes a caption means it.
 */
export async function updateMediaMeta(input: MediaMetaInput): Promise<Result<{ id: string }>> {
  const row = await db.media.findUnique({ where: { id: input.id }, select: { id: true } });
  if (!row) return fail("That media item no longer exists.");

  await db.media.update({
    where: { id: input.id },
    data: {
      ...(input.alt === undefined ? {} : { alt: input.alt.slice(0, 200) || null }),
      ...(input.caption === undefined ? {} : { caption: input.caption.slice(0, 300) || null }),
      ...(input.folder === undefined ? {} : { folder: input.folder || "general" }),
    },
  });

  await publishContent(["media"]);
  return ok({ id: input.id });
}

export type DeletedMedia = {
  readonly id: string;
  readonly originalName: string;
  /** How many files were removed from disk. */
  readonly filesRemoved: number;
};

/**
 * Delete the row, then the files — docs/06 section 3.
 *
 * In that order, and not the other way round. A row whose files are gone is a
 * broken image on a live page; files with no row are bytes nobody can reach,
 * which costs disk and nothing else. So the recoverable failure is the one
 * left possible.
 *
 * The in-use check covers the foreign keys and, by reading them, the JSON that
 * names a file: page sections (draft and live), posts, menus and settings
 * (D-175). `force` is there for somebody who means it.
 */
export async function deleteMedia(
  id: string,
  options: { force?: boolean } = {},
): Promise<Result<DeletedMedia>> {
  const row = await db.media.findUnique({
    where: { id },
    select: { id: true, originalName: true, fileName: true, variants: true },
  });
  if (!row) return fail("That media item no longer exists.");

  if (!options.force) {
    const covers = await db.post.findMany({
      where: { coverId: id },
      select: { title: true },
      take: 3,
    });
    if (covers.length > 0) {
      const names = covers.map((post) => `“${post.title}”`).join(", ");
      return fail(
        `That file is the cover image of ${names}. Change those posts first, or delete it anyway.`,
      );
    }
  }

  // The dashboard screens link media by foreign key, so unlike section JSON
  // their use *is* known. A gallery image or document page cannot exist
  // without its file (`Restrict`), so it is named here instead of surfacing
  // as a database error; a poster, logo or PDF just becomes empty (`SetNull`).
  const [
    galleryImages,
    docPages,
    posters,
    logos,
    pdfs,
    slides,
    popups,
    offerings,
    flags,
    people,
    pictures,
    texts,
    written,
  ] = await Promise.all([
    db.galleryImage.count({ where: { mediaId: id } }),
    db.companyDocumentPage.count({ where: { mediaId: id } }),
    db.video.count({ where: { posterMediaId: id } }),
    db.client.count({ where: { logoMediaId: id } }),
    db.companyDocument.count({ where: { pdfMediaId: id } }),
    db.heroSlide.count({ where: { imageMediaId: id } }),
    db.welcomePopup.count({ where: { OR: [{ desktopMediaId: id }, { mobileMediaId: id }] } }),
    db.offering.count({ where: { imageMediaId: id } }),
    db.country.count({ where: { flagMediaId: id } }),
    db.teamMember.count({ where: { photoMediaId: id } }),
    picturedWith(id),
    describedWith(id),
    options.force ? [] : writtenInto(id, row.fileName),
  ]);
  const uses = [
    galleryImages > 0 ? `${galleryImages} gallery image${galleryImages === 1 ? "" : "s"}` : null,
    docPages > 0 ? `${docPages} company document page${docPages === 1 ? "" : "s"}` : null,
    posters > 0 ? `${posters} video poster${posters === 1 ? "" : "s"}` : null,
    logos > 0 ? `${logos} client logo${logos === 1 ? "" : "s"}` : null,
    pdfs > 0 ? `${pdfs} document PDF${pdfs === 1 ? "" : "s"}` : null,
    slides > 0 ? `${slides} hero slide${slides === 1 ? "" : "s"}` : null,
    popups > 0 ? "the welcome popup" : null,
    offerings > 0 ? `${offerings} category or solution card${offerings === 1 ? "" : "s"}` : null,
    flags > 0 ? `${flags} country flag${flags === 1 ? "" : "s"}` : null,
    people > 0 ? `${people} team photo${people === 1 ? "" : "s"}` : null,
    pictures > 0 ? `${pictures} service or country picture${pictures === 1 ? "" : "s"}` : null,
    texts > 0 ? `${texts} long description${texts === 1 ? "" : "s"}` : null,
    ...written,
  ].filter((use): use is string => use !== null);
  if (uses.length > 0 && !options.force) {
    return fail(
      `That file is used by ${uses.join(", ")}. Remove it there first, or delete it anyway.`,
    );
  }

  // Forced: the rows that cannot outlive their file go with it.
  await db.$transaction([
    db.galleryImage.deleteMany({ where: { mediaId: id } }),
    db.companyDocumentPage.deleteMany({ where: { mediaId: id } }),
    db.heroSlide.deleteMany({ where: { imageMediaId: id } }),
    db.welcomePopup.deleteMany({ where: { desktopMediaId: id } }),
    db.media.delete({ where: { id } }),
  ]);

  const files = readVariants(row.variants).map((variant) => variant.file);
  // An image's `fileName` is a base path with no extension, so it is not a
  // file of its own; an SVG or PDF is.
  if (/\.[a-z0-9]{1,8}$/i.test(row.fileName)) files.push(row.fileName);

  let filesRemoved = 0;
  for (const file of files) {
    if (await deleteStored("media", file)) filesRemoved += 1;
  }

  await publishContent(["media", "managed"]);
  return ok({ id, originalName: row.originalName, filesRemoved });
}

async function picturedWith(mediaId: string): Promise<number> {
  const where = { imageMediaId: mediaId };
  const [services, countries] = await Promise.all([
    db.serviceDetail.count({ where }),
    db.country.count({ where }),
  ]);
  return services + countries;
}

/**
 * The pages, posts, menus and settings whose stored JSON names this file, in
 * words. They hold its id or its `/media/…` address, so both are looked for.
 * One read of each, on a click that happens a few times a week.
 */
async function writtenInto(mediaId: string, fileName: string): Promise<string[]> {
  const [pages, posts, menuItems, settings] = await Promise.all([
    db.page.findMany({
      select: {
        title: true,
        sections: { select: { data: true, envelope: true } },
        publishedRevision: { select: { snapshot: true } },
        seo: { select: { ogImageId: true } },
      },
    }),
    db.post.findMany({ select: { title: true, body: true } }),
    db.menuItem.findMany({ select: { label: true, link: true } }),
    db.siteSetting.findMany({ select: { group: true, data: true } }),
  ]);
  const names = (value: unknown) => {
    const text = JSON.stringify(value);
    return text.includes(`"${mediaId}"`) || text.includes(`/media/${fileName}`);
  };
  const quoted = (titles: readonly string[]) =>
    titles
      .slice(0, 3)
      .map((title) => `“${title}”`)
      .join(", ") + (titles.length > 3 ? ` and ${titles.length - 3} more` : "");
  const inPages = pages.filter((row) => names(row)).map((row) => row.title);
  const inPosts = posts.filter((row) => names(row.body)).map((row) => row.title);
  const inMenus = menuItems.filter((row) => names(row.link)).map((row) => row.label);
  const inSettings = settings.filter((row) => names(row.data));
  return [
    ...(inPages.length > 0 ? [`the page ${quoted(inPages)}`] : []),
    ...(inPosts.length > 0 ? [`the post ${quoted(inPosts)}`] : []),
    ...(inMenus.length > 0 ? [`the menu item ${quoted(inMenus)}`] : []),
    ...(inSettings.length > 0
      ? ["the site's settings (logo, company profile or share image)"]
      : []),
  ];
}

/** How many long descriptions show this file. They hold it in JSON, not by key. */
async function describedWith(mediaId: string): Promise<number> {
  const select = { longDescription: true } as const;
  const rows = await Promise.all([
    db.offering.findMany({ select }),
    db.client.findMany({ select }),
    db.country.findMany({ select }),
    db.serviceDetail.findMany({ select }),
  ]);
  return rows.flat().filter((row) => docUsesMedia(row.longDescription, mediaId)).length;
}

/* ── reading the JSON column back ───────────────────────────────────────── */

/**
 * The `variants` column, narrowed.
 *
 * Prisma types a JSON column as `JsonValue`, which is honest: the column holds
 * whatever was written to it, including by an earlier version of this file. So
 * each entry is checked rather than cast, and anything malformed is dropped —
 * a missing variant degrades to a smaller `srcSet`, where a cast would become
 * `undefined.w` inside a React render.
 */
export function readVariants(value: unknown): MediaVariant[] {
  if (!Array.isArray(value)) return [];

  const variants: MediaVariant[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const candidate = entry as Record<string, unknown>;
    if (
      typeof candidate.w === "number" &&
      typeof candidate.h === "number" &&
      typeof candidate.file === "string" &&
      typeof candidate.bytes === "number"
    ) {
      variants.push({
        w: candidate.w,
        h: candidate.h,
        file: candidate.file,
        bytes: candidate.bytes,
      });
    }
  }

  return variants.sort((left, right) => left.w - right.w);
}

function megabytes(bytes: number): string {
  const value = bytes / (1024 * 1024);
  return `${Number.isInteger(value) ? value : value.toFixed(1)} MB`;
}
