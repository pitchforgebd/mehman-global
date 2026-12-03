import { NextResponse } from "next/server";

import { db } from "@/server/db";
import { requirePermission } from "@/server/auth/guards";
import { ForbiddenError, UnauthorisedError } from "@/server/auth/errors";
import type { Permission } from "@/server/auth/permissions";
import { readStored, statStored } from "@/server/storage/files";

/**
 * CVs, job-order attachments and generated PDFs — docs/11 section 3, the
 * private counterpart to `/api/media`. Unlike that route there is no
 * extension whitelist: `PrivateFile.mime` is trusted because only server
 * code (`receiveUpload`, the PDF generator) ever writes a row here, never a
 * client-controlled path.
 *
 * `route.server.ts` so the static export leaves it out (D-084) — the same
 * reason `/api/media` has it.
 */
const OWNER_PERMISSION: Record<string, Permission> = {
  inquiry: "leads.inquiry:view",
  job_order: "leads.job_order:view",
  candidate: "leads.candidate:view",
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;

  const file = await db.privateFile.findUnique({
    where: { id },
    select: { path: true, mime: true, ownerType: true },
  });
  if (!file) return new NextResponse(null, { status: 404 });

  const permission = OWNER_PERMISSION[file.ownerType];
  if (!permission) return new NextResponse(null, { status: 404 });

  try {
    await requirePermission(permission);
  } catch (error) {
    if (error instanceof UnauthorisedError) return new NextResponse(null, { status: 401 });
    if (error instanceof ForbiddenError) return new NextResponse(null, { status: 403 });
    throw error;
  }

  const stored = await statStored("private", file.path);
  if (!stored) return new NextResponse(null, { status: 404 });

  const headers = new Headers({
    "Content-Type": file.mime,
    "Cache-Control": "private, max-age=0, must-revalidate",
    ETag: stored.etag,
    "Last-Modified": stored.modifiedAt.toUTCString(),
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  });

  const ifNoneMatch = request.headers.get("if-none-match");
  if (ifNoneMatch) {
    if (ifNoneMatch.split(",").some((tag) => tag.trim() === stored.etag)) {
      return new NextResponse(null, { status: 304, headers });
    }
  } else {
    const ifModifiedSince = request.headers.get("if-modified-since");
    const since = ifModifiedSince ? Date.parse(ifModifiedSince) : Number.NaN;
    if (!Number.isNaN(since) && Math.floor(stored.modifiedAt.getTime() / 1000) * 1000 <= since) {
      return new NextResponse(null, { status: 304, headers });
    }
  }

  headers.set("Content-Length", String(stored.sizeBytes));

  if (request.method === "HEAD") return new NextResponse(null, { status: 200, headers });
  return new NextResponse(readStored(stored), { status: 200, headers });
}

export const HEAD = GET;
