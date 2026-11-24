# 12 — Performance & Caching (keeping it lite on shared hosting)

## 1. Budgets (enforced in CI where possible)

| Metric | Budget |
|---|---|
| Public route first-load JS (gzip, incl. framework) | ≤ 160 KB home, ≤ 130 KB other pages — **not met, see D-031 and D-047**: Next + React alone are ~210 KB and the measured home page is 279 KB with Motion. The budget that can be held is first-party JS, not the total. |
| Client components per public page | only islands listed in `09 §8` + forms |
| LCP (mobile, 4G) | < 2.5 s |
| CLS | < 0.1 |
| INP | < 200 ms |
| TTFB cached page on host | < 300 ms |
| Node RSS at idle | < 250 MB |
| DB connections | ≤ `DB_CONNECTION_LIMIT` (5) per process |

CI step parses `next build` output (route sizes) and fails if budgets are exceeded.

## 2. Server-side

- Public loaders use `"use cache"` + `cacheLife("max")` + `cacheTag(...)`, keyed by `contentVersion` (see `01 §4`). After warm-up, a public page request does **one** tiny DB read every 5 s per process.
- Settings + menus are one cached call shared by layout and pages.
- Admin lists: `select` only needed columns, pagination always, no `include` of JSON blobs.
- Heavy work off the request path: PDF generation and email sending happen after the lead commit; retries in cron.
- Avoid large server dependencies in public routes (Tiptap, TanStack, dnd-kit are admin-only imports — check with bundle analyzer).

## 3. Client-side

- Server Components by default; client islands are small and leaf-level.
- `LazyMotion` with `domAnimation`; `m.*` instead of `motion.*`.
- Icons from the curated registry only.
- Popups/forms code loaded on demand (`next/dynamic` on first open/intent: hover/focus on CTA preloads).
- YouTube: thumbnail + play button; iframe (`youtube-nocookie.com`) injected on click.
- Google Maps: the iframe is rendered directly with `loading="lazy"`, so it costs nothing until it nears the viewport but is a real map when it arrives. The click-to-load gate this section used to require was removed in D-050 — it showed an empty grey panel where the office location should be, which the owner rejected. The privacy cost is real and recorded there.
- Logo marquee: CSS keyframes, not JS.
- Fonts: `next/font` self-hosted, subset `latin`, preload display font only.
- Images: pre-generated WebP variants, correct `sizes`, `priority` only on the LCP image, lazy for the rest.

## 4. HTTP caching

| Resource | Cache-Control |
|---|---|
| `/_next/static/*` | immutable 1 year (Next default) |
| `/media/*` | `public, max-age=31536000, immutable` |
| Public HTML | Next defaults for cached routes; ensure no `Set-Cookie` on public pages |
| `/api/og` | `public, max-age=31536000, immutable` (URL contains version) |
| Admin | `private, no-store` |

Enable gzip/brotli in `.htaccess` for static responses if Apache serves them (see `13`); Next compresses its own responses (`compress: true`).

## 5. Shared-host specifics

- **Build locally/CI, never on the server** (shared hosts kill long CPU-heavy processes).
- Cold starts: Passenger may stop idle apps; cron pings `/api/health` every 5 min to keep one process warm.
- Memory: start with `NODE_OPTIONS=--max-old-space-size=384` (adjust to the host's LVE limit; document in DECISIONS).
- Avoid timers/intervals in the app process (Passenger may spawn/kill processes) — use cron endpoints.
- Logs: write concise logs to stdout/stderr (Passenger log) — no verbose per-request logging in production.
