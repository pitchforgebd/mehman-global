import "server-only";

import { type z } from "zod";

import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";

/**
 * The two operations every settings group's own read/write pair reduces to
 * — Phase 9a. `readSmtpSettings`/`saveSmtpSettings` (Phase 8a) and
 * `readSecuritySettings` (Phase 5) each hand-roll this; ten more groups
 * doing it by hand is real, mechanical duplication of an already-proven
 * shape, which is what this extracts. Everything group-specific — secrets,
 * contrast validation, which groups bump the public cache — stays in that
 * group's own `src/server/settings/<group>.ts`.
 */

/**
 * Read a settings group, falling back when the row is missing or the data
 * no longer validates.
 *
 * Not cached: it is one primary-key read, and a settings screen that reads
 * its own just-saved row from a stale cache is worse than the extra query.
 * The public read path has its own cached copy (`src/content/sources/database.ts`'s
 * `loadSettings`), which is the one that matters for traffic.
 */
export async function readSettingsGroup<T>(
  group: string,
  schema: z.ZodType<T>,
  fallback: T,
): Promise<T> {
  const row = await db.siteSetting.findUnique({ where: { group } });
  if (!row) return fallback;

  const parsed = schema.safeParse(row.data);
  if (!parsed.success) {
    console.error(`[settings] the ${group} row does not validate; using defaults`);
    return fallback;
  }
  return parsed.data;
}

/** Upsert a settings group's row. The caller has already validated `data`. */
export async function writeSettingsGroup(
  group: string,
  data: Record<string, unknown>,
  updatedById: string | null,
): Promise<void> {
  await db.siteSetting.upsert({
    where: { group },
    create: { group, data: data as Prisma.InputJsonValue, updatedById },
    update: { data: data as Prisma.InputJsonValue, updatedById },
  });
}
