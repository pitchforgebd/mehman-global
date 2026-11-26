import { cacheLife } from "next/cache";

/**
 * The copyright year, for every build that has a server (D-084).
 *
 * An uncached `new Date()` during render makes the whole page dynamic under
 * Cache Components, which would cost the site its prerendering for one number.
 * Cached for a day, so the year is never more than a day stale.
 *
 * **The static export resolves this import to `copyright-year.static.ts`
 * instead** — see `turbopack.resolveAlias` in next.config.ts. An export runs
 * with Cache Components off, and `"use cache"` does not compile without it, so
 * this file is never reached in that build. TypeScript still sees this one,
 * which is why it is the real module and the static variant is the alias.
 */
// "use cache" requires an async function. This one has nothing to await, which
// is the point: the value is computed once and cached rather than read per
// request. The directive must sit immediately above the function to apply.
// eslint-disable-next-line @typescript-eslint/require-await
export async function getCopyrightYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
