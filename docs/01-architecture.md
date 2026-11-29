# 01 — Architecture

## 1. High-level view

```mermaid
flowchart LR
  subgraph Browser
    V[Visitor] -->|HTML/RSC| SITE
    A[Admin user] -->|HTML/RSC + Server Actions| ADMIN
  end

  subgraph cPanel["cPanel shared host (Apache + Passenger)"]
    direction TB
    P[proxy.ts<br/>headers, admin guard, nonce] --> SITE[(site) routes<br/>cached RSC]
    P --> ADMIN[(admin) routes<br/>dynamic RSC]
    SITE --> DAL
    ADMIN --> SA[Server Actions<br/>zod + permission checks]
    SA --> DAL
    DAL[Data Access Layer<br/>repositories + services] --> PRISMA[Prisma 7 client<br/>+ MariaDB adapter]
    DAL --> FS[(STORAGE_DIR<br/>media + private files)]
    DAL --> SMTP[[SMTP server]]
    CRON[cPanel cron → /api/cron/*] --> DAL
  end

  PRISMA --> DB[(MySQL / MariaDB)]
```

One Next.js application serves **three surfaces**:

1. **Public site** — `src/app/(site)` — server-rendered from cached content; tiny client islands for motion, menus, forms.
2. **Admin dashboard** — `src/app/(admin)/admin` — always dynamic, authenticated, permission-gated.
3. **System endpoints** — `src/app/api/*` — media serving, private file download, cron jobs, health check. (Mutations from the UI use **Server Actions**, not REST.)

## 2. Layers and rules

```
UI (RSC + client islands)
   │  reads via
   ▼
Content contract  ── src/content/contract.ts (types + zod)  ← shared by fixtures and DB
   │
Repositories (read)        Services (write / side effects)
src/server/repositories/*   src/server/services/*
   │                              │
   └──────────── Prisma client ───┘   + storage, mailer, pdf, crypto, rate-limit
```

Rules:

- **UI never imports Prisma.** Pages call repository functions; admin mutations call Server Actions that call services.
- Every file in `src/server/**` starts with `import "server-only"`.
- **Every Server Action and every mutating route handler** does, in this order: `requireUser()` → `requirePermission()` → `schema.parse()` → service call → audit log → cache invalidation → typed result.
- Services return `Result<T>` (`{ ok: true, data } | { ok: false, error, fieldErrors? }`) — never throw raw errors to the client.

## 3. Frontend-first strategy (the content contract)

Phases 1–3 build the entire public site **before** the database exists. To avoid a rewrite later:

```ts
// src/content/contract.ts (simplified). ReadOptions is { version, preview? };
// every read takes it, so cache keys change on publish.
export interface ContentSource {
  getSettings(opts: ReadOptions): Promise<PublicSettings>;
  getMenus(opts: ReadOptions): Promise<PublicMenus>;
  getPageByPath(path: string, opts: ReadOptions): Promise<PublicPage | null>;
  listPosts(query: PostQuery, opts: ReadOptions): Promise<Paginated<PostSummary>>;
  getPostBySlug(slug: string, opts: ReadOptions): Promise<PublicPost | null>;
  listServices(opts: ReadOptions): Promise<ServiceLink[]>; // menus, related-services, footer
  listCategories(opts: ReadOptions): Promise<Category[]>; // blog category routes and filters
  listSitemapEntries(opts: ReadOptions): Promise<SitemapEntry[]>;
  // Phase 3 added these two. Breadcrumbs walk stored parent ids rather than
  // splitting the URL, because the public URLs are flat (03 section 1) — the
  // trail cannot be recovered from the path.
  getBreadcrumbs(pageId: string, opts: ReadOptions): Promise<Crumb[]>;
  getLinkIndex(opts: ReadOptions): Promise<LinkIndex>; // resolves stored ids to paths
}
```

- `src/content/sources/fixtures.ts` — reads typed fixture files in `src/content/fixtures/**` (Phase 1–3).
- `src/content/sources/database.ts` — Prisma-backed implementation (Phase 4+).
- `src/content/index.ts` exports the active source, chosen by `CONTENT_SOURCE=fixtures|database`.
- Fixture files are typed with the **same zod schemas** the CMS uses (`04`). In Phase 4 the seed script imports these fixtures → the DB starts with exactly what the frontend was built with.

## 4. Rendering & caching model

- `next.config.ts`: `output: "standalone"`, `cacheComponents: true`, `images.loader: "custom"` (see `11`), `poweredByHeader: false`, `reactCompiler: true` (only if build is stable — verify in Phase 0).
- Public data loaders are `"use cache"` functions tagged with `cacheTag()` and `cacheLife("max")`.
- **Multi-process safe invalidation:** Passenger may run more than one Node process; an in-memory cache invalidated in one process would stay stale in another. Therefore every public loader takes a `contentVersion` argument:

```ts
// src/server/cache/version.ts
let memo = { version: 0, at: 0 };
export async function getContentVersion(): Promise<number> {
  await connection(); // this value belongs to a request, not to a build (D-091)
  if (Date.now() - memo.at < 5_000) return memo.version; // 5 s memo per process
  const row = await db.contentVersion.findUnique({ where: { id: 1 } });
  memo = { version: row?.version ?? 0, at: Date.now() };
  return memo.version;
}

// usage in a page
const v = await getContentVersion();
const page = await content.getPageByPath(path, { version: v }); // "use cache" inside, key includes version
```

Publishing anything = `contentVersion.version += 1` + `updateTag()`/`revalidateTag(tag, "max")` for the current process. All processes see the new version within ≤ 5 s. Cost: one primary-key read per process per 5 s. **Verified by measurement in Phase 4:** a changed row is invisible until the version is bumped and appears five seconds after it.

Because that read happens per request, the public layout sets `export const instant = false` — a route is `instant` by default under Cache Components and may touch nothing uncached. `connection()` above is what states that the read belongs to a request; without it the clock read is an unstable value and the build refuses it. Both halves, and the two cacheable alternatives that do not work, are in D-091.

- Admin routes are fully dynamic (they read cookies) and never use `"use cache"` for user-specific data.
- Draft preview uses Next `draftMode()` → loaders bypass cache and read draft sections.

## 5. Request lifecycle (public page)

1. `proxy.ts` — adds security headers; for `/admin/**` checks the session cookie exists (optimistic only) and adds a CSP nonce.
2. `src/app/(site)/[[...slug]]/page.tsx` resolves `path` → `content.getPageByPath()`.
3. Not found → check **Redirects** table → `permanentRedirect()` / `redirect()`; else log to **NotFoundLog** and render `not-found.tsx`.
4. Page found → `generateMetadata()` from SeoMeta + settings defaults; render `<SectionRenderer sections={page.sections} />`.
5. JSON-LD for the page is emitted server-side (see `08`).

## 6. Folder structure

```
.
├── CLAUDE.md
├── docs/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts                    # imports src/content/fixtures
├── prisma.config.ts
├── deploy/
│   ├── build-cpanel.sh            # build + assemble standalone bundle + zip
│   └── htaccess.example
├── public/                        # static, versioned assets only (fonts are via next/font)
├── src/
│   ├── proxy.ts
│   ├── env.ts                     # zod-validated env, fails fast at boot
│   ├── app/
│   │   ├── (site)/
│   │   │   ├── layout.tsx         # header, footer, popups, sticky bar
│   │   │   ├── [[...slug]]/page.tsx
│   │   │   ├── blog/page.tsx
│   │   │   ├── blog/[slug]/page.tsx
│   │   │   ├── blog/category/[slug]/page.tsx
│   │   │   └── not-found.tsx
│   │   ├── (admin)/admin/
│   │   │   ├── login/ ...         # public auth screens
│   │   │   └── (protected)/ ...   # dashboard modules (see 06)
│   │   ├── api/
│   │   │   ├── media/[...path]/route.ts
│   │   │   ├── files/[id]/route.ts       # private files, permission-checked
│   │   │   ├── cron/[job]/route.ts       # secret-protected
│   │   │   ├── og/route.tsx              # generated OG fallback
│   │   │   └── health/route.ts
│   │   ├── favicon.ico/route.ts
│   │   ├── sitemap.ts
│   │   ├── robots.ts
│   │   ├── manifest.ts
│   │   └── llms.txt/route.ts             # optional, toggle in SEO settings
│   ├── components/
│   │   ├── ui/                    # primitives (Button, Field, Dialog, …)
│   │   ├── site/                  # header, footer, nav, popups, sticky bar, breadcrumbs
│   │   ├── motion/                # Reveal, Stagger, CountUp, Marquee (client islands)
│   │   └── admin/                 # admin shell, data table, editors, pickers
│   ├── sections/                  # one folder per section type (see 04)
│   │   ├── registry.ts
│   │   └── <type>/{schema.ts,fields.ts,defaults.ts,render.tsx}
│   ├── content/
│   │   ├── contract.ts
│   │   ├── fixtures/
│   │   ├── sources/{fixtures.ts,database.ts}
│   │   └── index.ts
│   ├── server/
│   │   ├── db.ts
│   │   ├── auth/                  # session, password, totp, guards
│   │   ├── rbac/                  # permissions list, role helpers
│   │   ├── repositories/          # read models
│   │   ├── services/              # pages, posts, media, menus, settings, seo, leads, mail, pdf, audit
│   │   ├── security/              # rate-limit, crypto (AES-GCM), captcha, headers, sanitize-url
│   │   └── cache/
│   ├── actions/                   # server actions grouped by module
│   ├── lib/                       # pure helpers (no server-only)
│   ├── icons/registry.ts          # curated icon map (see 09)
│   ├── styles/globals.css         # Tailwind v4 @theme tokens
│   └── generated/prisma/          # Prisma client output (gitignored)
├── tests/
│   ├── unit/
│   └── e2e/
└── storage/                       # local dev only; prod uses STORAGE_DIR outside app root
```

## 7. Environment variables

| Name | Purpose |
|---|---|
| `NODE_ENV` | `production` on server |
| `APP_URL` | Canonical origin, e.g. `https://example.com` |
| `DATABASE_URL` | `mysql://user:pass@host:3306/db` (used by Prisma CLI) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Runtime adapter config (or parse from `DATABASE_URL`) |
| `DB_CONNECTION_LIMIT` | Default `5` — shared hosts cap connections per user |
| `CONTENT_SOURCE` | `fixtures` or `database` |
| `STORAGE_DIR` | Absolute path outside app root, e.g. `/home/user/storage` |
| `APP_ENCRYPTION_KEY` | 32-byte base64 key for AES-256-GCM (SMTP password, captcha secret, TOTP secrets) |
| `SESSION_SECRET` | 32-byte base64, used for HMAC of signed values (math captcha, preview tokens) |
| `CRON_SECRET` | Shared secret for `/api/cron/*` |
| `IP_HASH_SALT` | Salt for hashing IPs in logs |

`src/env.ts` validates all of these with zod at startup and crashes with a clear message if anything is missing.
