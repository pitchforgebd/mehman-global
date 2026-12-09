import { describe, expect, it } from "vitest";

import { mediaImgProps } from "@/lib/media-url";

describe("mediaImgProps", () => {
  it("sends a bare uploaded base path through the variant loader", () => {
    const props = mediaImgProps("/media/2026/11/abc-hero");
    expect(props.src).toBe("/media/2026/11/abc-hero-1280.webp");
    expect(props.srcSet).toBe(
      "/media/2026/11/abc-hero-480.webp 480w, /media/2026/11/abc-hero-768.webp 768w, " +
        "/media/2026/11/abc-hero-1280.webp 1280w, /media/2026/11/abc-hero-1920.webp 1920w",
    );
  });

  it.each(["/img/hero.jpg", "/media/2026/11/logo.svg", "/media/2026/11/profile.pdf"])(
    "leaves %s alone — it already names a real file",
    (path) => {
      expect(mediaImgProps(path)).toEqual({ src: path });
    },
  );
});
