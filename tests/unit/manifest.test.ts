import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

import { BAND, PAPER } from "@/styleguide/palette";
import { settings } from "@/content/fixtures/settings";

/**
 * `public/manifest.webmanifest` is a static file rather than an `app/manifest.ts`
 * route, because a metadata route cannot be statically exported without
 * `export const dynamic`, which `cacheComponents` rejects (D-084).
 *
 * A static file cannot read settings, so this is what stops the two drifting.
 * It is the whole reason the route existed.
 */
const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as Record<
  string,
  unknown
>;

describe("the web app manifest", () => {
  it("names the company exactly as settings does", () => {
    expect(manifest.name).toBe(settings.legalName);
    expect(manifest.short_name).toBe(settings.siteName);
    expect(manifest.description).toBe(settings.seo.defaultDescription);
  });

  it("uses the palette, not a colour someone typed", () => {
    expect(manifest.background_color).toBe(PAPER);
    expect(manifest.theme_color).toBe(BAND);
  });

  it("is not a PWA: no service worker, no install prompt", () => {
    expect(manifest.display).toBe("browser");
    expect(manifest).not.toHaveProperty("icons");
  });
});
