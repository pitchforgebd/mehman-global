import "server-only";

import { db } from "@/server/db";

/**
 * Content version — docs/01 section 4, decision D-005.
 *
 * Passenger may run several Node processes. An in-memory cache invalidated in
 * one process would stay stale in the others, so every public cached loader
 * takes this number as an argument: when it changes, the cache key changes in
 * every process. Publishing bumps the row.
 *
 * Cost: one primary-key read per process per 5 s.
 */
const MEMO_MS = 5_000;

let memo: { value: number; at: number } = { value: 0, at: 0 };

export async function getContentVersion(): Promise<number> {
  const now = Date.now();
  if (now - memo.at < MEMO_MS && memo.at !== 0) {
    return memo.value;
  }

  const row = await db.contentVersion.findUnique({ where: { id: 1 } });
  memo = { value: row?.version ?? 0, at: now };
  return memo.value;
}

/** Test seam: forget the memo so the next call hits the database. */
export function resetContentVersionMemo(): void {
  memo = { value: 0, at: 0 };
}
