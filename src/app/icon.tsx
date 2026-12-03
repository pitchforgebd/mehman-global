import { ImageResponse } from "next/og";

import { content, readOptions } from "@/content";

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
    const href = linkIndex.files[settings.branding.faviconMediaId];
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
        border: "3px solid #0a7d43",
      }}
    >
      <span style={{ fontSize: 14, fontWeight: 700, color: "#0a7d43" }}>MGS</span>
    </div>,
    size,
  );
}
