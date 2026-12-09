import { NextResponse } from "next/server";

import { mediaContentType } from "@/server/storage/paths";
import { nearestVariantPath, readStored, statStored } from "@/server/storage/files";

/**
 * Public media — docs/11 section 3.
 *
 * `next.config.ts` rewrites `/media/*` here, so the URL a page renders stays
 * clean and the handler is an implementation detail that can be replaced by an
 * Apache alias on a host that allows one (docs/11 section 3, still open in
 * docs/HOST-CHECKLIST).
 *
 * Named `route.server.ts` so the static export leaves it out, the same way it
 * leaves out `/api/health` (D-084): an export has no server, and a route that
 * reads the filesystem per request cannot be a file.
 *
 * Not cached, deliberately. `"use cache"` would hold image bodies in the
 * worker's memory, which is the one resource a shared host is meanest with;
 * the year-long `immutable` header puts the copies in browsers and in the
 * host's proxy instead. Filenames are content-unique (`<id>-<slug>-<w>.webp`),
 * so a changed image is a new URL and this is safe.
 */
const IMMUTABLE = "public, max-age=31536000, immutable";

async function statStoredNearest(requestPath: string) {
  const nearest = await nearestVariantPath("media", requestPath);
  return nearest ? await statStored("media", nearest) : null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await params;
  const requestPath = path.join("/");

  // The extension decides the type, from a whitelist (docs/11 section 3). An
  // unlisted extension is a 404 rather than a download with a guessed type:
  // an `.html` that reached the media folder would otherwise be stored XSS on
  // this site's own origin.
  const contentType = mediaContentType(requestPath);
  if (!contentType) return new NextResponse(null, { status: 404 });

  // A rung the original was too small to have falls back to the nearest width
  // that was stored — see `nearestVariantPath`.
  const file = (await statStored("media", requestPath)) ?? (await statStoredNearest(requestPath));
  if (!file) return new NextResponse(null, { status: 404 });

  const headers = new Headers({
    "Content-Type": contentType,
    "Cache-Control": IMMUTABLE,
    ETag: file.etag,
    "Last-Modified": file.modifiedAt.toUTCString(),
    "X-Content-Type-Options": "nosniff",
    // An SVG is served as a document by the browser if it is opened directly,
    // so it must not be able to script against this origin (docs/07 section 8).
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  });

  // 304 on either validator. `If-None-Match` wins when both are sent, which is
  // what RFC 9110 asks for, and is also the stronger check.
  const ifNoneMatch = request.headers.get("if-none-match");
  if (ifNoneMatch) {
    if (ifNoneMatch.split(",").some((tag) => tag.trim() === file.etag)) {
      return new NextResponse(null, { status: 304, headers });
    }
  } else {
    const ifModifiedSince = request.headers.get("if-modified-since");
    const since = ifModifiedSince ? Date.parse(ifModifiedSince) : Number.NaN;
    // Second precision: `Last-Modified` has no milliseconds, so comparing
    // against the raw mtime would 200 on every request for a file whose mtime
    // has any.
    if (!Number.isNaN(since) && Math.floor(file.modifiedAt.getTime() / 1000) * 1000 <= since) {
      return new NextResponse(null, { status: 304, headers });
    }
  }

  headers.set("Content-Length", String(file.sizeBytes));

  if (request.method === "HEAD") return new NextResponse(null, { status: 200, headers });
  return new NextResponse(readStored(file), { status: 200, headers });
}

export const HEAD = GET;
