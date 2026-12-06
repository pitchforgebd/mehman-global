import "server-only";

import { db } from "@/server/db";

/**
 * Reads for the 404 monitor — Phase 9b-1 Stage 2. `proxy.ts`'s
 * `recordNotFound()` is the only writer of `NotFoundLog`; `markResolved` and
 * `deleteNotFoundLog` (`src/server/seo/not-found.ts`) are the only other ones.
 */

export type NotFoundLogRow = {
  readonly path: string;
  readonly hits: number;
  readonly referrer: string | null;
  readonly lastSeenAt: Date;
  readonly resolved: boolean;
};

/**
 * Vulnerability-scanner noise, matched against the path alone — `proxy.ts`
 * logs no user agent (D-092's fire-and-forget write stays to one cheap
 * `upsert`), so a path pattern is the only signal available. These are paths
 * a Next.js site with no PHP, no WordPress and no `.git` checked in can never
 * legitimately 404 on for a human reason; what is left after filtering is
 * the broken-link noise the monitor exists for.
 */
const BOT_PATTERNS = [
  /wp-(admin|login|content|includes|json)/i,
  /xmlrpc\.php/i,
  /\.(php|asp|aspx|jsp|cgi)$/i,
  /\.(env|git|svn|htaccess|htpasswd)(\/|$)/i,
  /phpmyadmin|phpunit|adminer/i,
  /\/(wp-|wordpress|cpanel|webdav)/i,
  /\/\.well-known\/(?!security\.txt$)/i,
  /\/vendor\/|\/node_modules\//i,
  /\/(shell|cmd|eval|exec)\.(php|txt)?$/i,
];

export function isBotNoise(path: string): boolean {
  return BOT_PATTERNS.some((pattern) => pattern.test(path));
}

export async function listNotFoundLogs(options: {
  readonly hideBots?: boolean;
  readonly includeResolved?: boolean;
}): Promise<NotFoundLogRow[]> {
  const rows = await db.notFoundLog.findMany({
    where: options.includeResolved ? {} : { resolved: false },
    orderBy: { lastSeenAt: "desc" },
  });
  return options.hideBots ? rows.filter((row) => !isBotNoise(row.path)) : rows;
}
