/**
 * The public site's layout, in the static export (D-093).
 *
 * The same implementation as `layout.server.tsx` without `instant`, which the
 * export cannot carry because Cache Components is off there. It needs nothing
 * in its place: an export runs on fixtures, so the layout reads no database
 * and every page is baked at build time anyway.
 */
export { default } from "./site-layout";
