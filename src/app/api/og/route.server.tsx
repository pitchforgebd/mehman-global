import { ImageResponse } from "next/og";

import { content, readOptions } from "@/content";
import { env } from "@/env";
import imageLoader from "@/lib/image-loader";

/**
 * The branded OG-image fallback — docs/08 section A3, docs/14 Phase 9b-2
 * Stage 2.
 *
 * Rendered when neither a page/post's own OG image nor
 * `settings.seo.ogImage` is set (the three public `generateMetadata`
 * functions each fall through to this as the last rung). `next/og`'s
 * `ImageResponse` is the only image generator this codebase already uses
 * (`src/app/icon.tsx`, `src/app/apple-icon.tsx`) — no new dependency, lite
 * runtime (R3).
 *
 * `v=` carries `ReadOptions.version` so a branding change (logo, colours)
 * busts any cached copy of the old image — the version is already what
 * every other cached public read keys on (`src/content/sources/database.ts`).
 * The value itself is never read here; its only job is to appear in the
 * URL so the cache key changes.
 *
 * Named `route.server.ts` (D-084/D-135): a Route Handler that reads
 * settings is dynamic by nature, which `output: "export"`'s static build
 * cannot serve, so `pageExtensions` excludes this filename from that build
 * the same way it already excludes `/api/seo/indexnow-key` and
 * `/llms.txt`.
 */

const WIDTH = 1200;
const HEIGHT = 630;
const MAX_TITLE_LENGTH = 110;

const TYPE_LABELS: Record<string, string> = {
  page: "Mehman Global Services",
  article: "From the blog",
  category: "Blog",
};

function clamp(value: string, max: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const rawTitle = searchParams.get("title") ?? "";
  const rawType = searchParams.get("type") ?? "";

  const title = clamp(rawTitle || "Mehman Global Services", MAX_TITLE_LENGTH);
  const eyebrow = TYPE_LABELS[rawType] ?? "Mehman Global Services";

  const opts = await readOptions();
  const settings = await content.getSettings(opts);
  const primary = settings.branding.primaryColor || "#053c45";
  const accent = settings.branding.accentColor || "#1a7093";

  // A data URI, not a URL: `ImageResponse`'s own Satori internals fetch an
  // `<img src>` themselves, and refuse to resolve one that reaches a loopback
  // address — a real SSRF guard, but one that also fires on this app's own
  // `localhost` origin in dev, turning into an unhandled "failed to pipe
  // response" that drops the whole request rather than a missing logo.
  // Fetching the bytes here (same plain `fetch()` `icon.tsx` already uses,
  // which has no such restriction) and embedding them avoids Satori's own
  // network call entirely, in every environment, not just this one.
  let logoSrc: string | null = null;
  if (settings.branding.logoMediaId) {
    const linkIndex = await content.getLinkIndex(opts);
    const base = linkIndex.files[settings.branding.logoMediaId];
    // `base` has no width suffix — see `icon.tsx`'s own comment.
    const href = base ? imageLoader({ src: base, width: 48 }) : undefined;
    if (href) {
      const response = await fetch(new URL(href, env.APP_URL));
      if (response.ok) {
        const bytes = Buffer.from(await response.arrayBuffer());
        const mime = response.headers.get("content-type") ?? "image/webp";
        logoSrc = `data:${mime};base64,${bytes.toString("base64")}`;
      }
    }
  }

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px",
        background: primary,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        {logoSrc ? (
          // eslint-disable-next-line @next/next/no-img-element -- satori renders this, not the browser
          <img src={logoSrc} width={48} height={48} alt="" style={{ objectFit: "contain" }} />
        ) : (
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#ffffff",
            }}
          >
            <span style={{ fontSize: 18, fontWeight: 700, color: primary }}>MGS</span>
          </div>
        )}
        <span style={{ fontSize: 22, fontWeight: 600, color: "#ffffff" }}>{settings.siteName}</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <span
          style={{
            fontSize: 24,
            fontWeight: 600,
            color: accent,
          }}
        >
          {eyebrow}
        </span>
        <span
          style={{
            fontSize: 56,
            fontWeight: 700,
            lineHeight: 1.15,
            color: "#ffffff",
            maxWidth: 1000,
          }}
        >
          {title}
        </span>
      </div>
    </div>,
    {
      width: WIDTH,
      height: HEIGHT,
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    },
  );
}
