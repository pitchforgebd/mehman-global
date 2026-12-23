/**
 * This route in the build that has a server. The page itself is
 * `page-body.tsx`, shared with `page.static.tsx`; the two entry files differ
 * by `instant` alone, which the static export rejects outright (see
 * `../layout.server.tsx` for the same split and the reason, D-093).
 *
 * `instant = false`: the page reads `contentVersion` from MySQL before
 * anything else, so navigating to it waits for that read by design. Without
 * it the dev overlay reports a blocking route on every visit; the layout's
 * own `false` does not cover the page segment in Next 16.4 (D-163).
 */
export const instant = false;

export { default, generateMetadata, generateStaticParams } from "./page-body";
