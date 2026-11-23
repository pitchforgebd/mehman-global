# 11 — Media & Storage

## 1. Storage layout (production)

```
$STORAGE_DIR/                      # e.g. /home/<cpuser>/storage  — OUTSIDE the app folder, survives deploys
├── media/<yyyy>/<mm>/<id>-<slug>-<w>.webp     # public image variants
├── media/<yyyy>/<mm>/<id>-<slug>.svg|.pdf     # public SVG / documents
├── private/<yyyy>/<mm>/<random>.<ext>         # CVs, attachments, generated PDFs
├── backups/                                   # DB dumps (see 13)
└── tmp/                                       # upload staging, cleaned daily
```

Local dev: `./storage` (gitignored).

## 2. Upload flow (images) — resize in the browser

Goal: no native image library on the server.

1. Admin selects files in the media library.
2. A client-side worker (canvas / `OffscreenCanvas` when available) decodes the image, auto-orients, and produces **WebP** variants at widths `[480, 768, 1280, 1920]` (only widths ≤ original), quality 0.82, plus a 24 px-wide blur placeholder (base64).
3. Client uploads original metadata + variants via a Server Action (multipart).
4. Server validates each variant: magic bytes = WebP, dimensions via `image-size` match declared, total size limit, max dimension 2560.
5. Server writes files with random IDs, computes SHA-256 (dedupe: identical checksum → reuse existing media), creates `Media` row with `variants` JSON and `blurDataUrl`.
6. Alt text prompt; uploads without alt are flagged in the library and blocked from being placed in sections that require alt.

Fallback when the browser can't encode WebP (very old Safari): upload JPEG variants produced the same way.

SVG (permission `media:upload_svg`): server-side checks — reject if it contains `<script`, `on*=` attributes, `javascript:`, `<foreignObject`, external `href`; served with sandbox CSP (see `07 §7`).

PDF (company profile, certificates): stored as-is in `media/` (public) — size ≤ 10 MB, magic bytes `%PDF`.

## 3. Serving

- `GET /api/media/[...path]` → streams from `STORAGE_DIR/media` with:
  - path traversal protection (normalise + ensure prefix),
  - `Content-Type` from DB/extension whitelist,
  - `Cache-Control: public, max-age=31536000, immutable` (filenames are content-unique),
  - `ETag`, `Last-Modified`, and `304` support,
  - `X-Content-Type-Options: nosniff`.
- Public URL format: `/media/<yyyy>/<mm>/<file>` (rewrite `/media/*` → `/api/media/*` in `next.config.ts`).
- If the host allows, Apache can serve `$STORAGE_DIR/media` directly via a symlinked folder in the document root (faster, zero Node CPU). Decide in Phase 0 after testing the host; the Next route remains as fallback.

## 4. `next/image` custom loader

```ts
// src/lib/image-loader.ts
export default function loader({ src, width }: { src: string; width: number }) {
  // src is the media base path without width, e.g. /media/2026/11/abc-hero
  const widths = [480, 768, 1280, 1920];
  const w = widths.find((x) => x >= width) ?? widths[widths.length - 1];
  return `${src}-${w}.webp`;
}
```

The `<MediaImage media={…} sizes="…" />` component passes only widths that actually exist for that media item, width/height for CLS, `placeholder="blur"` with `blurDataUrl`, and `priority` for LCP images.

## 5. Media library features

Folders, search, filters (type, unused, missing alt), bulk delete (with in-use check), replace file (keeps ID and references), where-used index (computed by scanning section data/settings for media IDs — cached and refreshed on save), copy URL, download original variant.

## 6. Private files

- Never under `/media`. Only `GET /api/files/[id]` with permission checks per `ownerType` (candidate → `leads.candidate:view`, job_order → `leads.job_order:view`, inquiry → `leads.inquiry:view`).
- `Content-Disposition: attachment; filename="<safe name>"` (inline for PDF preview to authorised users), `Cache-Control: private, no-store`.
- Deleted when the parent lead is deleted or by retention cron.

## 7. Limits (configurable in Security settings)

| Type | Max |
|---|---|
| Image (before client resize) | 8 MB, 8000×8000 px |
| Stored image variant | 2560 px wide |
| Public PDF | 10 MB |
| CV | 5 MB |
| Job order attachments | 3 × 5 MB |
