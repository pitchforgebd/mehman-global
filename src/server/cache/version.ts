import "server-only";

import { connection } from "next/server";

import { db } from "@/server/db";

/**
 * Content version — docs/01 section 4, decision D-005.
 *
 * Passenger may run several Node processes. An in-memory cache invalidated in
 * one of them would stay stale in the others, so every public cached loader
 * takes this number as an argument: when it changes, the cache key changes in
 * every process. Publishing bumps the row.
 *
 * **This is the one read the public site does per request** (D-091). It is
 * deliberately not a `"use cache"` function, and the two attempts to make it
 * one both failed in instructive ways:
 *
 * - `cacheLife("max")` would cache the version forever, which is circular —
 *   the number whose job is to invalidate caches would itself never change.
 * - `cacheLife({ revalidate: 5 })`, the five seconds docs/01 asks for, expires
 *   between Next's cache-warming pass and its final prerender pass, so every
 *   database-backed route logged "Unexpected cache miss after cache warming
 *   phase" on each build before falling back to dynamic.
 *
 * So the read is marked for what it is: `connection()` states that this value
 * belongs to a request, not to a build. That is also what makes the memo legal
 * — reading the clock during a prerender is an unstable value and Cache
 * Components rejects it, but after `connection()` there is a request to be
 * relative to.
 *
 * Cost: one primary-key read per process per five seconds, exactly the budget
 * in docs/01 section 4. Everything the page actually renders comes from
 * `"use cache"` loaders keyed by the number this returns.
 */
let memo = { version: 0, at: 0 };

const MEMO_MS = 5_000;

export async function getContentVersion(): Promise<number> {
  await connection();

  if (Date.now() - memo.at < MEMO_MS) return memo.version;

  const row = await db.contentVersion.findUnique({ where: { id: 1 } });
  memo = { version: row?.version ?? 0, at: Date.now() };
  return memo.version;
}

/** Drops the memo, so a test can observe the next read. Not used at runtime. */
export function resetContentVersionMemo(): void {
  memo = { version: 0, at: 0 };
}
