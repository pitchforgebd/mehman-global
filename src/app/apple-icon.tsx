import { ImageResponse } from "next/og";

import { content, readOptions } from "@/content";
import imageLoader from "@/lib/image-loader";

/**
 * The Apple touch icon — Phase 9a, Stage 3. Same shape as `icon.tsx`, reading
 * `branding.appIconMediaId` instead of `branding.faviconMediaId`.
 *
 * Orthogonal to the manifest's own "not a PWA" decision
 * (`tests/unit/manifest.test.ts`): `<link rel="apple-touch-icon">` is the
 * "Add to Home Screen" bookmark icon Safari has used since long before web
 * app manifests existed, and has nothing to do with the `icons` key that
 * actually drives an installable-PWA prompt — that key stays deliberately
 * absent from `manifest.ts`.
 *
 * Unconfigured, this renders the same mark `icon.tsx` falls back to, at the
 * 180×180 Apple asks for. Moved aside for `pnpm build:static`
 * (`scripts/build-static.mjs`, D-084) alongside `icon.tsx` and `manifest.ts`.
 */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const opts = await readOptions();
  const settings = await content.getSettings(opts);

  if (settings.branding.appIconMediaId) {
    const linkIndex = await content.getLinkIndex(opts);
    const base = linkIndex.files[settings.branding.appIconMediaId];
    // See `icon.tsx`'s own comment: `base` has no width suffix, so it needs
    // the same loader a page's `<NextImage>` already runs it through before
    // it is a real, fetchable file.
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
        border: "16px solid #0a7d43",
      }}
    >
      <span style={{ fontSize: 64, fontWeight: 700, color: "#0a7d43" }}>MGS</span>
    </div>,
    size,
  );
}
