# 14 — Phase-by-Phase Roadmap

**Order:** Phase 0 (foundation) → Phases 1–3 (frontend, fixture data) → Phases 4–9 (backend + dashboard) → Phases 10–11 (hardening + launch).

**Rules for every phase**

1. Start in **plan mode**: read the relevant docs, produce a concrete plan (files to create/change, risks, open questions). Wait for approval.
2. Implement in small commits (`feat(phase-3): …`).
3. Phase is **done** only when all acceptance criteria pass, plus the global Definition of Done below.
4. Update `docs/PROGRESS.md` (checklist + notes + screenshots/links) and `docs/DECISIONS.md` (any decision made).
5. **Stop** and ask for review before starting the next phase.

**Global Definition of Done (every phase)**

- `typecheck`, `lint`, `test`, `build` all pass with zero errors and zero warnings that we introduced.
- No `any`, no `@ts-ignore` without a linked DECISIONS entry, no `console.log` left in code.
- New UI checked at 360, 768, 1280 px; keyboard-only navigation works; no console errors in the browser.
- Docs updated if behaviour differs from the spec.

---

## Phase 0 — Foundation & walking skeleton

**Goal:** a correctly configured project that already deploys to the real cPanel host, so hosting risks surface on day 1.

Tasks

- [ ] Create Next.js 16 app (TypeScript, App Router, `src/`, Turbopack), pin exact versions, choose package manager (pnpm default).
- [ ] TS strict settings (`02`), ESLint flat config, Prettier + Tailwind plugin, path alias `@/*`.
- [ ] Tailwind v4 with initial token skeleton from `09`.
- [ ] Folder structure from `01 §6` (empty modules with README stubs where useful).
- [ ] `src/env.ts` zod env validation + `.env.example`.
- [ ] Prisma 7 setup: `prisma.config.ts`, MariaDB adapter, minimal model `ContentVersion`, `src/server/db.ts`.
- [ ] `/api/health` returns `{ ok, db: "up", version }`.
- [ ] `proxy.ts` with baseline security headers.
- [ ] `next.config.ts`: `output: "standalone"`, `poweredByHeader: false`, `cacheComponents: true`, images custom loader stub, `/media/*` rewrite stub.
- [ ] Vitest + Playwright wired with one sample test each.
- [ ] GitHub Actions CI (typecheck, lint, unit, build, native-module scan).
- [ ] `deploy/build-cpanel.sh` + deploy the skeleton to a staging subdomain on the real host; verify Node version, DB connection through the adapter, memory use, restart behaviour, `x-forwarded-for` behaviour, outbound SMTP port reachability.
- [ ] `CLAUDE.md`, `PROGRESS.md`, `DECISIONS.md` initialised (actual versions recorded).

Acceptance

- Staging URL shows the skeleton page over HTTPS; `/api/health` reports DB up.
- CI green on main.
- Host limits and findings recorded in `DECISIONS.md`.

---

## Phase 1 — Design system & UI foundation

**Goal:** the visual language and all base components, approved before any page is built. Use the `unslop` skill.

Tasks

- [ ] Finalise fonts and tokens (`09 §3`) — load with `next/font`.
- [ ] Primitives: Container, Section (themes/spacing), Heading block (eyebrow/title/subtitle), Button/ButtonLink (variants, sizes, icon), Link, Badge/Tag, DataLabel (mono), Rule, Card variants, Accordion, Tabs, Dialog, Drawer, Lightbox, Breadcrumbs, Pagination, form Field/Input/Textarea/Select/Checkbox/FileInput/ErrorSummary, Toast.
- [ ] Icon registry (`src/icons/registry.ts`) + `<Icon name>` component.
- [ ] Motion islands: `MotionProvider` (LazyMotion + MotionConfig reducedMotion), `Reveal`, `Stagger`, `CountUp`, `Marquee` (CSS), `HeroSlider` shell.
- [ ] Site chrome: Header (desktop dropdown + Services panel), MobileNav drawer, Footer, StickyCtaBar, PopupHost (dialog shells only, forms come in Phase 3).
- [ ] `/_styleguide` dev-only route.

Acceptance

- Styleguide reviewed and approved (screenshots desktop + mobile in PROGRESS).
- Header/nav fully keyboard accessible; drawer traps focus; reduced-motion respected.
- Axe: 0 violations on styleguide.
- Unslop self-review: checklist from `09 §2` passes.

---

## Phase 2 — Section library & content contract

**Goal:** every section type from `04 §3` built as a server-rendered component with zod schema, fields descriptor, defaults, and fixtures.

Tasks

- [ ] `src/content/contract.ts` types; `src/content/sources/fixtures.ts`; `CONTENT_SOURCE` switch.
- [ ] `LinkValue` type + resolver (ID → path) working with fixtures.
- [ ] For each of the 27 section types: `schema.ts`, `fields.ts`, `defaults.ts`, `render.tsx`, all variants.
- [ ] `SectionRenderer` (maps instances → components, skips invisible, validates in dev and shows a visible error box for invalid data in dev only).
- [ ] `RichText` whitelist renderer + `sanitizeUrl`.
- [ ] `MediaImage` component (custom loader, blur, sizes) working with placeholder media fixtures.
- [ ] Fixture data: settings, menus, offices, services, and **all pages from `03 §3`** with original placeholder copy.
- [ ] Unit tests: every section schema accepts its defaults and its fixtures; rejects `href: "#"`; LinkValue resolver.

Acceptance

- Styleguide shows every section × variant from fixtures.
- All schemas tested; coverage of `src/sections/**/schema.ts` = 100%.

---

## Phase 3 — Public pages (frontend complete)

**Goal:** the full public site running on fixtures — looks and behaves like the final product.

Tasks

- [ ] `(site)/layout.tsx` with header/footer/popups/sticky bar from fixture settings & menus.
- [ ] `[[...slug]]/page.tsx` dynamic resolver + templates (home, standard, service, form) + breadcrumbs.
- [ ] All pages from `03 §1` assembled from fixtures.
- [ ] Blog index (cards, pagination, category filter), blog post (TOC, share, related), category page — fixtures.
- [ ] Forms UI (client validation with the shared zod schemas): contact, consultation, quick job demand, quick CV, **multi-step Job Order**, full CV form — submit handlers are stubs returning a mocked success (real backend in Phase 8).
- [ ] Popups wired to `kind: "popup"` links and URL hash.
- [ ] `not-found.tsx`, `error.tsx`, `loading` states where useful.
- [ ] Metadata from fixtures (`generateMetadata`), JSON-LD helpers (Organization, WebSite, Breadcrumb, FAQ, Service, BlogPosting) — values from fixtures.
- [ ] `sitemap.ts`, `robots.ts`, `manifest.ts` from fixtures.
- [ ] Playwright: visit every route (200, one h1, no console errors), open/close popups, complete Job Order steps with validation, axe on key pages.
- [ ] Lighthouse run on Home, Overseas Recruitment, a blog post, Contact (mobile) — record scores.

Acceptance

- All routes render on 360–1536 px without overflow or layout breaks.
- Lighthouse mobile ≥ 95 on all four categories for the four key pages (with placeholder images).
- JS budgets from `12 §1` met.
- Owner review of the complete frontend → approved before backend starts.

---

## Phase 4 — Database, data layer & seed

**Goal:** real data behind the same contract.

Tasks

- [ ] Full Prisma schema from `05`; first migration.
- [ ] `prisma/seed.ts` importing fixtures (pages → PageSection + initial PageRevision as published, menus, settings, posts, roles, first Super Admin).
- [ ] `src/content/sources/database.ts` implementing the contract (cached loaders, contentVersion keying).
- [ ] Redirect lookup + NotFoundLog in the catch-all route.
- [ ] Storage service (`STORAGE_DIR`), `/api/media/[...path]` route, `/media` rewrite.
- [ ] Switch `CONTENT_SOURCE=database`; Playwright suite from Phase 3 passes unchanged.

Acceptance

- Site renders identically from DB (visual spot-check + e2e green).
- A changed DB value appears on the site after a version bump within ≤ 5 s.
- Migration + seed run cleanly on staging host.

---

## Phase 5 — Authentication, RBAC & security core

**Goal:** secure access to the admin.

Tasks

- [x] Password hashing (scrypt), sessions (`__Host-sid` over https, `sid` otherwise — D-098), login/logout, idle/absolute timeouts.
- [x] Rate limiting service + lockout.
- [x] TOTP 2FA setup/verify + recovery codes; enforcement per role — **built, enforced for nobody by default** (D-096).
- [x] Password reset + invites. Mailer core reads SMTP from settings and prints the message to stderr until Phase 9 sets them, which is the owner's decision rather than a dev catcher.
- [x] RBAC: permission list, default roles seeded, `requireUser/requirePermission/can`, `createAction()` wrapper with audit logging.
- [x] Encryption util (AES-256-GCM) for settings secrets.
- [x] `proxy.ts`: admin optimistic redirect, admin nonce CSP, public CSP, headers per `07 §8` — `upgrade-insecure-requests` only over https (D-097).
- [x] Unit tests: hashing, token hashing, rate limiter arithmetic, permission checks, `createAction` (unauthorised/forbidden/invalid/thrown, each asserting the handler did not run). E2E: login, 2FA, lockout, reset, invite, headers.

Acceptance

- Security tests green; admin routes unreachable without session; forbidden actions return 403-equivalent results even when called directly.
  - Met, with one part deferred: there is no permission-gated action in Phase 5 to call directly, since the auth actions are deliberately outside `createAction`. The unit tests prove the handler does not run on the unauthorised, forbidden, invalid and thrown paths; the end-to-end version lands in Phase 6 with the first real action.
- Headers verified with an external scanner (securityheaders-style check) on staging: A or better.
  - **Deferred to Phase 11.** There is no public staging URL yet. Every directive is asserted as a string in `tests/e2e/security-headers.spec.ts` in the meantime.

---

## Phase 6 — Admin shell, dashboard home, users & media

Tasks

- [x] Admin layout (sidebar by permission, top bar, user menu), admin design per `09 §10`. **Command palette deferred to Phase 6.5** — the owner's own "core first, polish after" call before the phase began.
- [x] Dashboard home widgets (`06 §2`), with the ones that need Phase 8/9 data (leads, sparkline, SEO/404 counts) left absent rather than invented.
- [x] Users (list, invite, suspend, force logout, reset 2FA), Roles (matrix), Profile (password, 2FA, sessions), Audit log viewer.
- [x] Media library with browser-side resizing pipeline (`11`), alt enforcement, delete rules (blocked if in use as a post cover, unless forced). **Where-used index and replace-in-place deferred to Phase 6.5** — an honest "unused" filter needs a scan this phase did not build, and replace needs its own handling given the year-long immutable cache on a content-unique filename.

Acceptance

- Role matrix changes take effect immediately; last Super Admin protected; escalation impossible (tests).
  - Met. `tests/unit/users-service.test.ts` exercises `roleChangeProblem` / `removalProblem` / `canAssignRole` directly against the live service, and `tests/e2e/users.spec.ts` asserts the matrix's own Super-Admin-read-only state and the save round trip.
- Upload of 20 large photos works on a mid laptop; resulting variants correct; server memory stays within budget.
  - Met, measured rather than assumed: 20 photos at 2000×1500 (~3 MP, 23 MB of source bytes total) uploaded in one batch in 12.2 seconds, 20 of 20 stored, the server answering its health check immediately after. See `docs/PROGRESS.md`.

---

## Phase 7 — CMS: pages, sections, menus, blog

Tasks

- [ ] Pages list/create/duplicate/delete rules.
- [ ] Section editor generated from `fields.ts` (all field types incl. list, link, icon, image, richtext), add-section picker, reorder, visibility, duplicate, delete.
- [ ] Autosave, unsaved-changes guard, `Cmd/Ctrl+S`.
- [ ] Draft preview (draftMode) + live preview pane.
- [ ] Publish/unpublish, revisions list + restore, `hasUnpublishedChanges`.
- [ ] Services manager (order, icon, summary) feeding menus/related-services/footer.
- [ ] Menu manager (tree, LinkValue editor, preview).
- [ ] Blog: posts (Tiptap JSON), categories, tags, scheduling, revisions.
- [ ] Every mutation: permission check, audit, version bump, tag update.

Acceptance

- An editor (Editor role) can change any text/image of any section on any page, reorder sections, publish, and see it live within 5 s.
- Restore of a revision works; slug change auto-creates a 301.
- E2E covers: edit hero title → publish → public page shows it.

---

## Phase 8 — Forms backend, leads & email

Tasks

- [ ] Server Actions for all 6 forms with full pipeline (`10 §3`): validation, honeypot, time-trap, captcha (math + Turnstile), rate limits, private file storage.
- [ ] Job Order PDF (pdf-lib) + reference numbers.
- [ ] Email templates (`10 §4`), EmailLog, immediate send + cron retry, Settings → Email with test button.
- [ ] Leads modules: inquiries, job orders, candidates — list, filters, detail, status, notes, assign, reply-by-email, CSV export, protected file download.
- [ ] Cron endpoints: emails, cleanup, retention, scheduled-posts.

Acceptance

- Each form: happy path, validation errors, spam rejection, rate limit, oversized/forged file rejection — all covered by tests.
- With SMTP disabled, leads are saved and emails are retried later.
- CV download impossible without permission (tested by direct URL).

---

## Phase 9 — Site settings & SEO module

Tasks

- [ ] Settings groups UI (`06 §1` Settings) with zod per group; branding (logo light/dark, favicon, app icon, default OG, brand colours with contrast validation), contact & offices, social, header/footer, popups, forms, integrations, security, maintenance.
- [ ] Dynamic favicon route, manifest, icons, theme colour from settings.
- [ ] SEO tab per page/post/category with SERP + social previews and on-page checks (`08 B1`).
- [ ] SEO overview, defaults, redirects manager (+CSV), 404 monitor, robots/sitemap/verification, IndexNow, llms.txt toggle.
- [ ] OG fallback generator `/api/og`.
- [ ] Analytics IDs → scripts + CSP hosts added automatically; optional consent banner.

Acceptance

- Changing logo/favicon/OG/contact info in settings updates the whole site within 5 s.
- Playwright SEO crawl over sitemap passes (`08 C`).
- Rich Results Test passes for Organization, Breadcrumb, FAQ, BlogPosting on staging.

---

## Phase 10 — Hardening, performance & QA

Tasks

- [ ] Run the full `16-qa-checklist.md`.
- [ ] Security review against `07` (manual + automated: dependency audit, header scan, authz tests on every action, upload fuzzing with forged files).
- [ ] Performance pass: budgets, Lighthouse on all templates, bundle analyzer, DB query review (no N+1, indexes used).
- [ ] Accessibility audit (axe + manual keyboard + screen reader spot checks with NVDA/VoiceOver).
- [ ] Cross-browser/device pass.
- [ ] Error monitoring approach (structured server logs with request ids; optional external service if the owner wants).
- [ ] Content QA: no placeholder numbers/text left (automated check for fixture markers).

Acceptance

- Checklist 100% complete or each exception approved and logged.

---

## Phase 11 — Production launch & handover

Tasks

- [ ] Production Node app, DB, env, SSL, `.htaccess`, cron jobs, backups, SPF/DKIM/DMARC.
- [ ] Migrate + seed production; create real admin accounts; enforce 2FA for admins.
- [ ] Real content entry support (client logos, documents, photos) and final content QA.
- [ ] Turn off "discourage search engines"; submit sitemap to Google Search Console & Bing; verify.
- [ ] Handover docs: `docs/ADMIN-GUIDE.md` (non-technical, with screenshots), `docs/OPERATIONS.md` (deploy, rollback, backups, cron, secrets rotation).
- [ ] Post-launch check after 48 h: errors, 404 monitor, email deliverability, Core Web Vitals.

Acceptance

- Live site passes smoke test; owner signs off.
