import "server-only";

import { db } from "@/server/db";

/**
 * The signed-in person's own sessions — docs/06 section 1, docs/07 section 3.
 *
 * A read model, in the shape `src/server/repositories/audit.ts` sets: explicit
 * row type, no Prisma model leaking outwards, no caching of anything that
 * depends on a session.
 *
 * **Co-located with the one screen that uses it, rather than put in
 * `src/server/repositories`.** Repositories there are read models for a list
 * anybody with a permission may open; this one is scoped to the caller by
 * construction — `userId` is the signed-in user's and nothing here takes a
 * filter that could widen it. Keeping it beside the profile screen is how a
 * reader knows that "sessions" in the admin means somebody else's problem
 * (`users:manage` force-logout, Phase 6's users screen) and this means yours.
 */
export type OwnSession = {
  readonly id: string;
  /** Derived from the stored user agent — see `deviceFrom`. */
  readonly device: string;
  /**
   * Whether an address was recorded, which is all that can honestly be shown:
   * the column holds a sha256 and nothing can turn it back into an address.
   */
  readonly addressRecorded: boolean;
  readonly lastSeenAt: Date;
  readonly createdAt: Date;
  readonly current: boolean;
};

/**
 * Every live session for this account, this one first.
 *
 * `expiresAt > now` is in the query because expired rows are removed lazily:
 * `readSession` deletes one when it is next presented, so a laptop that was
 * closed three weeks ago still has a row until somebody uses that cookie
 * again. Listing it as an active session would be alarming and wrong.
 */
export async function ownSessions(userId: string, currentSessionId: string): Promise<OwnSession[]> {
  const rows = await db.session.findMany({
    where: { userId, expiresAt: { gt: new Date() } },
    orderBy: { lastSeenAt: "desc" },
    select: {
      id: true,
      userAgent: true,
      ipHash: true,
      lastSeenAt: true,
      createdAt: true,
    },
  });

  return (
    rows
      .map((row) => ({
        id: row.id,
        device: deviceFrom(row.userAgent),
        addressRecorded: row.ipHash !== null,
        lastSeenAt: row.lastSeenAt,
        createdAt: row.createdAt,
        current: row.id === currentSessionId,
      }))
      // This device first, whenever it was last seen. The row the reader is
      // looking for is the one they must not sign out by mistake.
      .sort((left, right) => Number(right.current) - Number(left.current))
  );
}

/**
 * "Chrome on Windows", from a user agent string.
 *
 * Five regular expressions rather than `ua-parser-js`. CLAUDE.md's lite
 * runtime rule is one reason, but the better one is that the answer barely
 * matters: a person identifies their own session by "this device" and by when
 * it was last seen, and the device name is a hint beside those. A dependency
 * whose job is to be subtly more accurate about something nobody decides on is
 * a dependency with no case.
 *
 * **The derived words are rendered, never the stored string.** A user agent is
 * whatever the client sent — 255 characters of anything — so echoing it into
 * another administrator's screen would hand a visitor a line of copy on it.
 * Anything unrecognised comes back as "Unknown device".
 */
export function deviceFrom(userAgent: string | null): string {
  if (!userAgent) return "Unknown device";

  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /OPR\//.test(userAgent)
      ? "Opera"
      : /Chrome\//.test(userAgent)
        ? "Chrome"
        : /Firefox\//.test(userAgent)
          ? "Firefox"
          : /Safari\//.test(userAgent)
            ? "Safari"
            : null;

  const platform = /Windows NT/.test(userAgent)
    ? "Windows"
    : /iPhone/.test(userAgent)
      ? "iPhone"
      : /iPad/.test(userAgent)
        ? "iPad"
        : /Android/.test(userAgent)
          ? "Android"
          : /Mac OS X|Macintosh/.test(userAgent)
            ? "macOS"
            : /Linux/.test(userAgent)
              ? "Linux"
              : null;

  if (browser && platform) return `${browser} on ${platform}`;
  return browser ?? platform ?? "Unknown device";
}
