import "server-only";

import { createReadStream } from "node:fs";
import { mkdir, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname } from "node:path";
import { Readable } from "node:stream";

import { resolveWithin, type StorageArea } from "@/server/storage/paths";

/**
 * Reading and writing files under `STORAGE_DIR` — docs/11 sections 1 and 3.
 *
 * Node's `fs` and nothing else. Every image variant is produced in the browser
 * before upload (docs/11 section 2) precisely so the server never needs sharp,
 * which CLAUDE.md non-negotiable 3 bans: the host has no build toolchain and a
 * native binary compiled here would be the wrong one there.
 *
 * Nothing in this file takes a path from a request without passing it through
 * `resolveWithin`, which is the only traversal check.
 */

export type StoredFile = {
  /** Absolute path on disk. */
  readonly absolutePath: string;
  readonly sizeBytes: number;
  readonly modifiedAt: Date;
  /** `W/"<size>-<mtime>"` — weak, because the body is not hashed per request. */
  readonly etag: string;
};

export async function statStored(
  area: StorageArea,
  requestPath: string,
): Promise<StoredFile | null> {
  const absolutePath = resolveWithin(area, requestPath);
  if (!absolutePath) return null;

  try {
    const stats = await stat(absolutePath);
    if (!stats.isFile()) return null;

    return {
      absolutePath,
      sizeBytes: stats.size,
      modifiedAt: stats.mtime,
      // Floored: `mtimeMs` is fractional on every platform that reports
      // sub-millisecond times, and `(1738…​.12).toString(16)` puts a dot in
      // the middle of the tag.
      etag: `W/"${stats.size.toString(16)}-${Math.floor(stats.mtimeMs).toString(16)}"`,
    };
  } catch {
    // ENOENT is the common case and is not an error worth logging: it is a
    // visitor following a stale URL.
    return null;
  }
}

/**
 * The stored width closest to the one asked for, as a request path, or null.
 *
 * The loader always asks for a rung of the 480/768/1280/1920 ladder, but a
 * small original is stored at its own width only (`variantWidthsFor`: never
 * upscaled), so `<base>-480.webp` may not exist for a 300px logo. Rather than
 * 404, the smallest stored width at or above the one asked for is served, or
 * the largest there is. Variants of one upload never change, so the answer is
 * as cacheable as the file itself.
 */
export async function nearestVariantPath(
  area: StorageArea,
  requestPath: string,
): Promise<string | null> {
  const match = /^(.*)-(\d+)\.webp$/.exec(requestPath);
  if (!match) return null;
  const [, stem = "", wantedText = ""] = match;
  const prefix = `${basename(stem)}-`;

  const absolutePath = resolveWithin(area, requestPath);
  if (!absolutePath) return null;

  let names: string[];
  try {
    names = await readdir(dirname(absolutePath));
  } catch {
    return null;
  }

  const widths: number[] = [];
  for (const name of names) {
    if (!name.startsWith(prefix) || !name.endsWith(".webp")) continue;
    const middle = name.slice(prefix.length, -".webp".length);
    if (/^\d+$/.test(middle)) widths.push(Number(middle));
  }
  if (widths.length === 0) return null;

  const wanted = Number(wantedText);
  const chosen =
    widths.filter((width) => width >= wanted).sort((a, b) => a - b)[0] ?? Math.max(...widths);
  return `${stem}-${chosen}.webp`;
}

/** A web stream for a response body. */
export function readStored(file: StoredFile): ReadableStream<Uint8Array> {
  return Readable.toWeb(createReadStream(file.absolutePath)) as ReadableStream<Uint8Array>;
}

/**
 * Write a file, creating its folders.
 *
 * Writes to a temporary name in the same directory and renames, so a reader
 * never sees a half-written file: `rename` within one filesystem is atomic,
 * and a crashed upload leaves a `.part` behind rather than a truncated image
 * that would then be cached for a year by the serving route.
 */
export async function writeStored(
  area: StorageArea,
  requestPath: string,
  data: Uint8Array,
): Promise<string> {
  const absolutePath = resolveWithin(area, requestPath);
  if (!absolutePath) throw new Error(`Refusing to write outside ${area}: ${requestPath}`);

  await mkdir(dirname(absolutePath), { recursive: true });
  const staging = `${absolutePath}.${Date.now().toString(36)}.part`;
  await writeFile(staging, data, { flag: "wx" });
  await rename(staging, absolutePath);
  return absolutePath;
}

export async function deleteStored(area: StorageArea, requestPath: string): Promise<boolean> {
  const absolutePath = resolveWithin(area, requestPath);
  if (!absolutePath) return false;

  try {
    await rm(absolutePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * The `<yyyy>/<mm>` prefix every upload goes under.
 *
 * Date-partitioned because one flat folder of every upload the agency ever
 * made becomes slow to list over FTP and slow for the host's own backup, and
 * because it makes "everything from last March" answerable without the
 * database.
 */
export function datePrefix(now: Date = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}/${month}`;
}
