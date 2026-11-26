import { NextResponse } from "next/server";

import { env } from "@/env";
import { getBuildInfo } from "@/lib/build-info";

/**
 * Health endpoint — docs/14 Phase 0, docs/13 section 7.
 *
 * Two jobs: prove the database is reachable through the driver adapter, and
 * give the cPanel cron something to hit every 5 minutes so Passenger keeps one
 * worker warm (docs/12 section 5).
 *
 * 200 when the database answers, 503 when it does not, so an uptime monitor
 * reports the outage without parsing the body.
 *
 * On `DEPLOY_PROFILE=preview` there is no database by design (D-082), so the
 * check is skipped and the endpoint answers 200 with `db: "skipped"`. Reporting
 * a frontend-only preview as **down** would be false, and it would train
 * whoever watches this endpoint to ignore it.
 *
 * No `export const dynamic` here: under cacheComponents the route segment
 * config options are rejected at build time, and routes are uncached by default
 * unless they opt in with "use cache". This handler must never be cached.
 */

const DB_TIMEOUT_MS = 3_000;

async function checkDatabase(): Promise<{ up: boolean; ms: number; error?: string }> {
  const started = Date.now();
  try {
    // Imported here rather than at the top so a preview, which has no database
    // credentials, never constructs the client at all.
    const { db } = await import("@/server/db");
    await Promise.race([
      db.$queryRaw`SELECT 1`,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`timed out after ${DB_TIMEOUT_MS}ms`)), DB_TIMEOUT_MS),
      ),
    ]);
    return { up: true, ms: Date.now() - started };
  } catch (error) {
    // Never leak a driver message to the public in production (docs/07 section 5).
    const message = error instanceof Error ? error.message : "unknown error";
    return {
      up: false,
      ms: Date.now() - started,
      error: env.NODE_ENV === "production" ? "unavailable" : message,
    };
  }
}

export async function GET(): Promise<NextResponse> {
  const preview = env.DEPLOY_PROFILE === "preview";
  const database = preview ? null : await checkDatabase();
  const build = getBuildInfo();

  return NextResponse.json(
    {
      ok: database?.up ?? true,
      db: database ? (database.up ? "up" : "down") : "skipped",
      profile: env.DEPLOY_PROFILE,
      ...(database ? { dbLatencyMs: database.ms } : {}),
      ...(database?.error ? { dbError: database.error } : {}),
      version: build.version,
      commit: build.commit,
      builtAt: build.builtAt,
      node: process.version,
      uptimeSec: Math.round(process.uptime()),
    },
    {
      status: (database?.up ?? true) ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
