import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { db } from "@/server/db";

/**
 * The 404 monitor's two writes — Phase 9b-1 Stage 2. `proxy.ts`'s
 * `recordNotFound()` is the only writer of new rows and hit counts; this is
 * what the admin screen does to a row once a human has looked at it.
 */

export type ResolvedNotFoundLog = { readonly path: string };

/** "Resolved" means a human has looked at it, not that the URL now exists —
    there is no un-resolve: looking at it again after it resurfaces (`hits`
    climbing, `lastSeenAt` moving) is just marking it resolved a second time. */
export async function markResolved(path: string): Promise<Result<ResolvedNotFoundLog>> {
  const existing = await db.notFoundLog.findUnique({ where: { path }, select: { path: true } });
  if (!existing) return fail("That entry no longer exists.");

  await db.notFoundLog.update({ where: { path }, data: { resolved: true } });
  return ok({ path });
}

export async function deleteNotFoundLog(path: string): Promise<Result<ResolvedNotFoundLog>> {
  const existing = await db.notFoundLog.findUnique({ where: { path }, select: { path: true } });
  if (!existing) return fail("That entry no longer exists.");

  await db.notFoundLog.delete({ where: { path } });
  return ok({ path });
}
