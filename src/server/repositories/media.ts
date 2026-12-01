import "server-only";

import { mediaSrc, readVariants, type MediaVariant } from "@/server/services/media";
import { db } from "@/server/db";
import type { Paged } from "@/server/repositories/audit";
import type { MediaKind, Prisma } from "@/generated/prisma/client";

/**
 * The media library, as the screen reads it — docs/06 section 3, docs/11
 * section 5.
 *
 * The same three rules as `src/server/repositories/audit.ts`, which is the
 * worked example: an explicit row type rather than the Prisma model, no
 * `"use cache"` because an admin list is per-request and session-dependent
 * (docs/15 section 2), and pagination as a total plus a page rather than a
 * cursor, because the screen shows page numbers.
 *
 * `Paged<Row>` is imported from the audit repository rather than copied. It is
 * the shape every admin list returns, and a second declaration of it would
 * drift the first time one of them gained a field.
 *
 * One thing this file deliberately does not answer: whether a file is in use.
 * docs/11 section 5 wants an "unused" filter, and an honest one has to scan
 * every section's JSON and every setting for the id — that is the where-used
 * index, and it is deferred to Phase 6.5 rather than faked here with a count
 * of post covers, which would call a logo used on nine pages "unused".
 */
export type MediaRow = {
  readonly id: string;
  readonly kind: MediaKind;
  /** The public URL. For an image it has no width or extension — the loader adds those. */
  readonly src: string;
  /** The stored path, relative to the media folder. */
  readonly fileName: string;
  readonly originalName: string;
  readonly mime: string;
  readonly sizeBytes: number;
  readonly width: number | null;
  readonly height: number | null;
  readonly variants: readonly MediaVariant[];
  readonly blurDataUrl: string | null;
  readonly alt: string | null;
  readonly caption: string | null;
  readonly folder: string;
  readonly createdAt: Date;
  readonly uploadedBy: { readonly id: string; readonly name: string } | null;
};

/**
 * The uploader's name, which costs a second query.
 *
 * `Media.uploadedById` is a plain column with no foreign key to `User` — the
 * schema made it that way on purpose, because an upload outlives the account
 * that made it and a cascade or a `SetNull` would be the wrong answer either
 * way. So there is no relation for Prisma to include and the names are looked
 * up by id. One query for a page of forty-eight tiles, not forty-eight.
 */
async function uploaderNames(ids: readonly (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (unique.length === 0) return new Map();

  const users = await db.user.findMany({
    where: { id: { in: unique } },
    select: { id: true, name: true },
  });
  return new Map(users.map((user) => [user.id, user.name]));
}

export type MediaQuery = {
  readonly page: number;
  readonly perPage: number;
  /** Matches the uploader's file name or the alt text (docs/06 section 3). */
  readonly q?: string | undefined;
  readonly kind?: MediaKind | undefined;
  readonly folder?: string | undefined;
  /** Only files with no alt text — the ones blocked from sections that require it. */
  readonly missingAlt?: boolean | undefined;
};

const SELECTION = {
  id: true,
  kind: true,
  fileName: true,
  originalName: true,
  mime: true,
  sizeBytes: true,
  width: true,
  height: true,
  variants: true,
  blurDataUrl: true,
  alt: true,
  caption: true,
  folder: true,
  createdAt: true,
  uploadedById: true,
} satisfies Prisma.MediaSelect;

type Selected = Prisma.MediaGetPayload<{ select: typeof SELECTION }>;

function toRow(row: Selected, uploaders: Map<string, string>): MediaRow {
  const uploaderName = row.uploadedById ? uploaders.get(row.uploadedById) : undefined;

  return {
    id: row.id,
    kind: row.kind,
    src: mediaSrc(row.fileName),
    fileName: row.fileName,
    originalName: row.originalName,
    mime: row.mime,
    sizeBytes: row.sizeBytes,
    width: row.width,
    height: row.height,
    variants: readVariants(row.variants),
    blurDataUrl: row.blurDataUrl,
    alt: row.alt,
    caption: row.caption,
    folder: row.folder,
    createdAt: row.createdAt,
    // Null when the account has been deleted as well as when nobody was
    // recorded: either way there is no name to show.
    uploadedBy:
      row.uploadedById && uploaderName ? { id: row.uploadedById, name: uploaderName } : null,
  };
}

function whereFrom(query: MediaQuery): Prisma.MediaWhereInput {
  const clauses: Prisma.MediaWhereInput[] = [];

  if (query.q) {
    // The uploader's name and the alt text, because those are the two things a
    // person remembers about a file. `contains` is case-insensitive here: the
    // columns use MySQL's default `_ci` collation, so asking Prisma for a mode
    // would be asking for something the driver cannot do on MySQL anyway.
    clauses.push({
      OR: [{ originalName: { contains: query.q } }, { alt: { contains: query.q } }],
    });
  }
  if (query.kind) clauses.push({ kind: query.kind });
  if (query.folder) clauses.push({ folder: query.folder });
  // Both spellings of "no alt": the column is nullable and the admin form
  // clears it to null, but a row written before that could hold an empty
  // string, and a filter that misses those is worse than no filter.
  if (query.missingAlt) clauses.push({ OR: [{ alt: null }, { alt: "" }] });

  return clauses.length > 0 ? { AND: clauses } : {};
}

export async function listMedia(query: MediaQuery): Promise<Paged<MediaRow>> {
  const where = whereFrom(query);
  const page = Math.max(1, query.page);
  // Capped here as well as in the action's schema: a repository that trusts
  // its caller for `take` is one query string away from selecting the table.
  const perPage = Math.min(96, Math.max(1, query.perPage));

  const [rows, total] = await Promise.all([
    db.media.findMany({
      where,
      // Newest first: the file somebody is looking for is almost always the one
      // they have just uploaded.
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: SELECTION,
    }),
    db.media.count({ where }),
  ]);

  const uploaders = await uploaderNames(rows.map((row) => row.uploadedById));

  return {
    rows: rows.map((row) => toRow(row, uploaders)),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getMedia(id: string): Promise<MediaRow | null> {
  const row = await db.media.findUnique({ where: { id }, select: SELECTION });
  if (!row) return null;
  return toRow(row, await uploaderNames([row.uploadedById]));
}

export type MediaFolder = { readonly folder: string; readonly count: number };

/**
 * The folders in use, with a count each — docs/11 section 5.
 *
 * Read off the rows rather than kept in a table of their own. A folder here is
 * a label on a file and nothing else: there is no tree, no nesting and no
 * empty folder, because an empty folder is a thing an editor has to tidy up
 * and this is a flat library of a few hundred files. `general` is the column
 * default, so it always appears.
 */
export async function listFolders(): Promise<MediaFolder[]> {
  const groups = await db.media.groupBy({
    by: ["folder"],
    _count: { _all: true },
    orderBy: { folder: "asc" },
  });

  return groups.map((group) => ({ folder: group.folder, count: group._count._all }));
}

/** How many files have no alt text, for the filter's own label. */
export async function countMissingAlt(): Promise<number> {
  return await db.media.count({
    where: { kind: "IMAGE", OR: [{ alt: null }, { alt: "" }] },
  });
}
