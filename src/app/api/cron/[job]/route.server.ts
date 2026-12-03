import { NextResponse } from "next/server";

import { requireCronSecret } from "@/server/security/cron-auth";
import { runCleanupCron } from "@/server/cron/cleanup";
import { runEmailsCron } from "@/server/cron/emails";
import { runRetentionCron } from "@/server/cron/retention";
import { runScheduledPostsCron } from "@/server/cron/scheduled-posts";

/**
 * The cron dispatcher — docs/13 section 7. One route rather than four, so
 * `CRON_SECRET` is checked in one place. `GET`, matching docs/13's own curl
 * example (no `-X`). `route.server.ts` so the static export leaves it out
 * (D-084) — cPanel's scheduler calls this over plain HTTP, which a static
 * export has no server to answer.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ job: string }> },
): Promise<Response> {
  const denied = requireCronSecret(request);
  if (denied) return denied;

  const { job } = await params;

  switch (job) {
    case "emails":
      return NextResponse.json(await runEmailsCron());
    case "cleanup":
      return NextResponse.json(await runCleanupCron());
    case "retention":
      return NextResponse.json(await runRetentionCron());
    case "scheduled-posts":
      return NextResponse.json(await runScheduledPostsCron());
    default:
      return new NextResponse(null, { status: 404 });
  }
}
