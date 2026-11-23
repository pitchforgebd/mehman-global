import { describe, expect, it } from "vitest";

import imageLoader from "@/lib/image-loader";

/**
 * docs/11 section 4 — the loader maps a requested width onto the nearest
 * pre-generated variant. Getting this wrong means either a 404 or a needlessly
 * large download on every image on the site.
 */
describe("image loader", () => {
  const src = "/media/2026/11/abc-hero";

  it("picks the smallest variant that covers the requested width", () => {
    expect(imageLoader({ src, width: 320 })).toBe(`${src}-480.webp`);
    expect(imageLoader({ src, width: 480 })).toBe(`${src}-480.webp`);
    expect(imageLoader({ src, width: 481 })).toBe(`${src}-768.webp`);
    expect(imageLoader({ src, width: 1280 })).toBe(`${src}-1280.webp`);
  });

  it("falls back to the largest variant beyond the top width", () => {
    expect(imageLoader({ src, width: 4000 })).toBe(`${src}-1920.webp`);
  });
});
