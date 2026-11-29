import "server-only";

import { isAbsolute, join, normalize, resolve, sep } from "node:path";

import { env } from "@/env";

/**
 * Where uploads live, and how a request path becomes a file path — docs/11
 * section 1.
 *
 * `STORAGE_DIR` is outside the app folder on the host (`/home/<cpuser>/storage`)
 * so a deploy can replace the application without touching what visitors and
 * candidates uploaded. Locally it is `./storage`, gitignored.
 *
 * It is optional in `env` because the static export has no filesystem to serve
 * from (D-082). This module is where it stops being optional: anything calling
 * in is about to touch a file.
 */
export const STORAGE_SUBDIRS = ["media", "private", "backups", "tmp"] as const;

export type StorageArea = (typeof STORAGE_SUBDIRS)[number];

export function storageRoot(): string {
  const dir = env.STORAGE_DIR;
  if (!dir) {
    throw new Error(
      "STORAGE_DIR is required to read or write uploads. " +
        "It is unset because DEPLOY_PROFILE=preview, which serves fixtures and has no storage.",
    );
  }
  // Relative in dev (`./storage`), absolute on the host, where it is outside
  // the app folder.
  //
  // Concatenated rather than `resolve(process.cwd(), dir)`, which Turbopack's
  // static analysis reads as filesystem access relative to the project and
  // answers by tracing **the whole project** — every source file and all of
  // `public/` — into the standalone output. The build says so in a warning
  // that is easy to scroll past, and the result would be a deploy bundle
  // several times the size it needs to be on a host that charges for disk.
  if (isAbsolute(dir)) return normalize(dir);
  return normalize(`${process.cwd()}/${dir}`);
}

export function areaRoot(area: StorageArea): string {
  return join(storageRoot(), area);
}

/**
 * A request path (`2026/11/abc-photo-640.webp`) to an absolute file path, or
 * `null` if it escapes its area.
 *
 * The check is on the **resolved** path, not on the input, because that is the
 * only form a traversal cannot survive: `..%2f..%2f.env`, a backslash on
 * Windows, a double-encoded separator and an absolute path all normalise to
 * something outside the root, and all of them are rejected by the same
 * comparison. Matching a blacklist of `..` spellings is the version of this
 * check that gets bypassed.
 *
 * The trailing separator on the prefix matters: without it, `…/storage/media`
 * would also accept `…/storage/media-backup/secret`.
 */
export function resolveWithin(area: StorageArea, requestPath: string): string | null {
  if (requestPath.includes("\0")) return null;

  const root = areaRoot(area);
  const candidate = resolve(root, requestPath);

  if (candidate !== root && !candidate.startsWith(root + sep)) return null;
  return candidate;
}

/**
 * What `/api/media` is allowed to serve, by extension — docs/11 section 3.
 *
 * A whitelist, and the `Content-Type` comes from it rather than from the
 * request or from a sniffed body: an uploader who gets an `.html` into the
 * media folder would otherwise have stored-XSS on the site's own origin.
 * Anything not listed is a 404, not a download with a guessed type.
 */
const MEDIA_TYPES = new Map<string, string>([
  ["webp", "image/webp"],
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
  ["png", "image/png"],
  ["svg", "image/svg+xml"],
  ["pdf", "application/pdf"],
  ["ico", "image/x-icon"],
]);

export function mediaContentType(filePath: string): string | null {
  const extension = filePath.toLowerCase().split(".").pop();
  if (!extension) return null;
  return MEDIA_TYPES.get(extension) ?? null;
}
