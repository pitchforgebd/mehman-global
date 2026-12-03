import type { MetadataRoute } from "next";

import { content, readOptions } from "@/content";
import { BAND, PAPER } from "@/styleguide/palette";

/**
 * The web app manifest — Phase 9a.
 *
 * A dynamic route rather than the static `public/manifest.webmanifest` file
 * it replaces, because the name and description now come from `siteName`/
 * `legalName`/`seo.defaultDescription` in settings instead of being typed
 * twice. The primary deploy (`output: "standalone"`) handles a dynamic
 * metadata route exactly like any other cached read; only the separate
 * `pnpm build:static` Netlify-zip path cannot (D-084, Cache Components is
 * off there and a metadata route must be statically renderable) — this file
 * is moved aside for that one build (`scripts/build-static.mjs`), which has
 * no manifest at all rather than a stale one, matching how that build
 * already has no sitemap.
 *
 * **Still not a PWA** (unchanged from the file this replaces): no `icons`
 * key, `display: "browser"`. `tests/unit/manifest.test.ts` pins both.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  // No "use cache" here, same as sitemap.ts: the caching lives in
  // `content.getSettings` itself (`loadSettings`'s own cacheTag/cacheLife,
  // keyed by `opts.version`), not in this route.
  const opts = await readOptions();
  const settings = await content.getSettings(opts);

  return {
    name: settings.legalName,
    short_name: settings.siteName,
    description: settings.seo.defaultDescription,
    start_url: "/",
    display: "browser",
    background_color: PAPER,
    theme_color: BAND,
  };
}
