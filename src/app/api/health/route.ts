import { NextResponse } from "next/server";

import { db } from "@/server/db";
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
 * No `export const dynamic` here: under cacheComponents the route segment
 * config options are rejected at build time, and routes are uncached by default
 * unless they opt in with "use cache". This handler must never be cached.
 */

const DB_TIMEOUT_MS = 3_000;

async function checkDatabase(): Promise<{ up: boolean; ms: number; error?: string }> {
  const started = Date.now();
  try {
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
  const database = await checkDatabase();
  const build = getBuildInfo();

  return NextResponse.json(
    {
      ok: database.up,
      db: database.up ? "up" : "down",
      dbLatencyMs: database.ms,
      ...(database.error ? { dbError: database.error } : {}),
      version: build.version,
      commit: build.commit,
      builtAt: build.builtAt,
      node: process.version,
      uptimeSec: Math.round(process.uptime()),
    },
    {
      status: database.up ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
