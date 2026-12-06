import { NextResponse } from "next/server";

import { ForbiddenError, UnauthorisedError } from "@/server/auth/errors";
import { requirePermission } from "@/server/auth/guards";
import { exportRedirectsCsv } from "@/server/seo/redirects";

/**
 * CSV export for the redirects manager — Phase 9b-1 Stage 2, same shape as
 * `api/leads/inquiries/export`: a `GET` route rather than a Server Action,
 * so a browser can navigate straight to a download URL; `route.server.ts`
 * so the static export leaves it out (D-084).
 */
export async function GET(): Promise<Response> {
  try {
    await requirePermission("redirects:manage");
  } catch (error) {
    if (error instanceof UnauthorisedError) return new NextResponse(null, { status: 401 });
    if (error instanceof ForbiddenError) return new NextResponse(null, { status: 403 });
    throw error;
  }

  const csv = await exportRedirectsCsv();

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="redirects.csv"',
    },
  });
}
