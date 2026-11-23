# 08 — SEO (technical + SEO module)

Two parts: (A) technical SEO built into the framework, always on; (B) a dedicated **SEO module** in the dashboard so non-developers can manage everything.

## A. Technical SEO (built in)

### A1. Rendering & crawlability

- All public content is server-rendered HTML (no client-only content). Stats numbers, FAQ answers, gallery captions, tabs/accordion content exist in the HTML.
- One `<h1>` per page (page-hero title or the first hero slide), logical `h2`→`h3` order enforced by section components (sections use `h2`, cards `h3`).
- Semantic landmarks: `header`, `nav`, `main`, `footer`, `article` (blog), `section` with `aria-labelledby`.
- Internal links are real `<a href>` (Next `Link`), never JS-only buttons. Dropdown parents without a page are `<button>`, not `href="#"`.
- Pagination: `/blog?page=2` with self-referencing canonical, plain `<a>` next/prev links.
- 404 returns real status 404; removed content can return **410** via the redirects manager.
- URL rules: lowercase, hyphenated, no trailing slash, no duplicate paths. `proxy.ts` normalises: uppercase → lowercase (301), trailing slash → none (301). `www`/non-`www` and `http→https` canonicalised in `.htaccess` (see `13`).

### A2. Metadata (`generateMetadata`)

Priority: page SeoMeta → computed from content → global defaults.

- `title`: `metaTitle` or `title` + template (`%s | Site Name`), home uses its own title without the template.
- `description`: `metaDescription` or first 155 chars of the first text block.
- `alternates.canonical`: absolute `APP_URL + path` unless overridden.
- `robots`: from SeoMeta; global "discourage search engines" switch (staging) forces `noindex, nofollow` everywhere.
- Open Graph: `og:title`, `og:description`, `og:url`, `og:type` (website/article), `og:image` (1200×630) with width/height/alt, `og:site_name`, `og:locale`.
- Twitter card: `summary_large_image`.
- Article extras: `article:published_time`, `modified_time`, `section`, `tag`.
- Verification metas: Google, Bing (from settings).
- Icons/manifest from branding settings (`favicon.ico` route, `icon`, `apple-touch-icon`, `manifest.ts` with theme colour).

### A3. OG image fallback

If a page/post has no OG image and no default is set, `/api/og?title=…&type=…` (Next `ImageResponse`) renders a branded card (logo + title + eyebrow) using our fonts. Responses cached (`Cache-Control: public, max-age=31536000, immutable`, URL includes content version).

### A4. Structured data (JSON-LD, server-rendered)

| Where | Types |
|---|---|
| Every page | `WebSite` (with `publisher`), `Organization` / `EmploymentAgency` (name, logo, url, sameAs, contactPoint[], address, foundingDate, licence identifier via `identifier`) |
| Contact page | `ContactPage` + one `LocalBusiness` (`EmploymentAgency`) per office with address/telephone/geo |
| About | `AboutPage` |
| Service pages | `Service` (serviceType, provider → Organization, areaServed[]) |
| FAQ sections | `FAQPage` (only questions visible on the page) |
| Blog post | `BlogPosting` (headline, image, datePublished, dateModified, author, publisher) |
| All non-home pages | `BreadcrumbList` |
| Video sections | `VideoObject` (name, thumbnailUrl, uploadDate, embedUrl) when data is provided |
| Testimonials | **no** `Review` markup for self-hosted testimonials (violates Google guidelines) |

JSON-LD is built from typed helpers (`src/server/seo/schema.ts`) and validated in unit tests.

### A5. Sitemaps & robots

- `app/sitemap.ts`: all published pages with `includeInSitemap`, published posts, categories with ≥ 1 post. `lastModified` only (no priority/changefreq — ignored by Google). Split into multiple sitemaps via `generateSitemaps` if > 5,000 URLs (not expected).
- Image entries for blog cover images.
- `app/robots.ts`: from settings; defaults: allow `/`, disallow `/admin`, `/api/`, `/*?preview=`; `Sitemap:` line. Staging switch → `Disallow: /`.
- Optional `llms.txt` (toggle): site summary + links to key pages, generated from settings + published services.

### A6. Performance as SEO

Core Web Vitals targets and techniques in `12`. Key items: LCP image `priority` + `fetchPriority="high"`, responsive `srcset` from pre-generated variants, fonts self-hosted with `display: swap` and fallback metric adjustment, no layout shift from banners/popups, lazy YouTube, lazy maps.

### A7. Images

- Alt text **required** for every content image (CMS validation); decorative images flagged explicitly (`alt=""`).
- Descriptive file names generated from alt/slug on upload (`overseas-recruitment-team-1280.webp`).
- Width/height always set.

### A8. Indexing helpers

- **IndexNow** (Bing, Yandex, etc.): optional key in settings; on publish/unpublish of a page or post, ping with the changed URL (fire-and-forget, logged).
- Google: sitemap submission is manual in Search Console (documented in handover).

## B. SEO Module (dashboard)

### B1. Per-page / per-post SEO tab

- Meta title (live counter, pixel-width estimate, target 30–60 chars), meta description (70–160), focus keyword, slug editor with warning when changing a published slug (offers to auto-create a 301).
- Google SERP preview (desktop + mobile) and social share preview (Facebook/LinkedIn/X card).
- OG title/description/image override.
- Canonical override, robots index/follow toggles, include in sitemap.
- Schema type select + extra fields (e.g. Service `areaServed`).
- **On-page checks** (computed live, shown as pass/warn/fail): title length, description length, focus keyword in title / description / H1 / first paragraph / slug, one H1, heading order, images missing alt, internal links count ≥ 2, external links have rel, word count, duplicate title/description across site, OG image present and 1200×630.

### B2. SEO overview (`/admin/seo`)

- Site health score (aggregate of checks across published pages/posts).
- Issues table: page, issue, severity, "fix" link to the right tab.
- Duplicates: titles, descriptions.
- Orphan pages (not linked from menus or other pages).

### B3. Defaults

- Title template, home title/description, default OG image, Twitter handle, organisation schema fields (legal name, licence number, founding date, sameAs list, logo), default locale.

### B4. Redirects manager

- CRUD: from path, to (path or absolute URL), code (301/302/307/308/410), active, note, hit counter.
- Validation: no loops, no chains (warn and offer to collapse), `from` must not be a live page path.
- CSV import/export.
- Auto-created when a published slug changes.

### B5. 404 monitor

- Table of 404 paths with hits, last seen, referrer; actions: "create redirect", "ignore". Bot noise filter (ignore paths like `/wp-admin`, `.php`, `.env` — counted but hidden by default).

### B6. Robots, sitemap & verification

- robots extra rules (textarea with validation), staging "discourage search engines" switch with a red banner in the admin while active.
- Sitemap preview list + exclude toggles.
- Google/Bing verification codes, IndexNow key, llms.txt toggle and intro text.
- Analytics IDs live in Integrations settings (GA4/GTM/Meta Pixel), loaded with `next/script` `afterInteractive`/`lazyOnload` and only after consent if a consent banner is enabled.

## C. Acceptance checks (automated where possible)

- Playwright test visits every published URL from the sitemap: status 200, one `h1`, title and description present, canonical absolute, JSON-LD parses, no `noindex` (in production config), images have `alt`.
- Lighthouse SEO = 100 on key templates.
- Rich Results Test passes for FAQ, BlogPosting, Breadcrumb, Organization (manual check, recorded in QA).
