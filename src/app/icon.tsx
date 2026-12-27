import { ImageResponse } from "next/og";

import { content, readOptions } from "@/content";
import imageLoader from "@/lib/image-loader";

/**
 * The favicon — Phase 9a. Replaces the static `icon.svg` this route
 * shadows (Next's `app/icon.*` convention claims one slot; a static file and
 * a generator cannot both occupy it), because `branding.faviconMediaId` now
 * exists and a static file cannot read it.
 *
 * Unconfigured, this renders exactly the mark `icon.svg` used to — same
 * circle, same "MGS" monogram, same colours — so nothing visibly changes
 * until an admin actually sets a favicon. Configured, it serves the chosen
 * media file's own bytes directly rather than re-rendering it, since an
 * arbitrary uploaded image is not something to redraw through Satori.
 *
 * Moved aside for `pnpm build:static` (`scripts/build-static.mjs`, D-084):
 * that build has no server and Cache Components off, so a generator route
 * cannot survive it. The export ships with no favicon rather than a stale
 * one, matching how it already ships with no sitemap.
 */
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default async function Icon() {
  const opts = await readOptions();
  const settings = await content.getSettings(opts);

  if (settings.branding.faviconMediaId) {
    const linkIndex = await content.getLinkIndex(opts);
    const base = linkIndex.files[settings.branding.faviconMediaId];
    // `base` is the media's bare path with no width suffix — correct for a
    // page's own `<NextImage>`, which runs it through this same loader
    // itself, but not directly fetchable: `/api/media/[...path]` 404s
    // anything without a real extension. The custom loader is the one place
    // that already knows how to turn a bare path into an actual stored file.
    const href = base ? imageLoader({ src: base, width: size.width }) : undefined;
    if (href) {
      const response = await fetch(new URL(href, process.env.APP_URL ?? "http://localhost"));
      if (response.ok) {
        return new Response(response.body, {
          headers: { "Content-Type": response.headers.get("content-type") ?? "image/png" },
        });
      }
    }
  }

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#ffffff",
        borderRadius: "50%",
        border: "3px solid #0a7f43",
      }}
    >
      <span style={{ fontSize: 14, fontWeight: 700, color: "#0a7f43" }}>MGS</span>
    </div>,
    size,
  );
}
