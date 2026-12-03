import "server-only";

import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { env } from "@/env";

/**
 * The cron endpoints' only gate — docs/13 section 7.
 *
 * cPanel's scheduler calls these over plain HTTP with one shared header, not
 * a signed-in session, so there is no `requirePermission` to reach for. A
 * missing `CRON_SECRET` refuses every request rather than allowing them,
 * since an unset secret on a production host is a misconfiguration, not an
 * invitation.
 */
export function requireCronSecret(request: Request): Response | null {
  const secret = env.CRON_SECRET;
  if (!secret) return new NextResponse(null, { status: 503 });

  const given = request.headers.get("x-cron-secret");
  if (!given || given.length !== secret.length) {
    return new NextResponse(null, { status: 401 });
  }
  if (!timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return new NextResponse(null, { status: 401 });
  }
  return null;
}
