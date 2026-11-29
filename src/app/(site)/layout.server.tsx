/**
 * The public site's layout, in the build that has a server (D-093).
 *
 * The implementation is in `site-layout.tsx`, imported by both this file and
 * `layout.static.tsx`, because the two builds differ by exactly one line:
 * `instant`. `pageExtensions` in `next.config.ts` decides which of the two is
 * a layout — `*.server.tsx` everywhere except the export, `*.static.tsx` only
 * in the export — the same mechanism that makes `/api/health` a route
 * everywhere but the export (D-084).
 *
 * `instant` is Cache Components' replacement for `export const dynamic`, and
 * it defaults to true: a route must produce its shell without touching
 * anything uncached. Every public page reads `contentVersion` first, because
 * that number is the cache key for everything below it (docs/01 section 4,
 * D-005) and it comes from MySQL, so the shell cannot be built without one
 * round trip. The alternative — streaming the header and footer behind
 * Suspense — would ship a page whose chrome arrives after the shell, to save a
 * primary-key read that is memoised for five seconds per worker.
 *
 * It cannot simply live in `site-layout.tsx`: the export has Cache Components
 * off, and Next rejects the `instant` config outright when it is, whatever its
 * value. It is set on the layout rather than on each page because it is a
 * property of the whole public tree — all nine route files below read through
 * `readOptions()`.
 */
export const instant = false;

export { default } from "./site-layout";
