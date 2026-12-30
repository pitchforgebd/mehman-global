# PROGRESS

Update at the end of every phase (and when pausing mid-phase). Newest notes on top within each phase.

| Phase | Status | Started | Completed | Reviewer sign-off |
|---|---|---|---|---|
| 0 — Foundation & walking skeleton | ✅ Done (host deploy deferred by owner — see D-019) | 2026-11-23 | 2026-11-23 | Owner, 2026-11-23 |
| 1 — Design system & UI foundation | 🟦 In review | 2026-11-23 | 2026-11-24 | |
| 2 — Section library & content contract | 🟦 In review | 2026-11-25 | 2026-11-25 | |
| 3 — Public pages (frontend complete) | 🟦 In review | 2026-11-25 | 2026-11-26 | |
| 3.5 — Design pass | 🟦 In review | 2026-11-26 | 2026-11-26 | |
| 3.6 — Reference pass | 🟦 In review | 2026-11-26 | 2026-11-26 | |
| 4 — Database, data layer & seed | 🟦 In review (redirects + 404 log moved to Phase 9 — D-095) | 2026-11-29 | 2026-11-30 | |
| 5 — Auth, RBAC & security core | 🟦 In review (2FA off by default — D-096) | 2026-11-30 | 2026-12-01 | |
| 6 — Admin shell, dashboard, users & media | 🟦 In review (Cmd+K palette, where-used index, file replace, bulk delete deferred to 6.5 — owner's call) | 2026-12-01 | 2026-12-01 | |
| 7 — CMS: pages, sections, menus, blog | 🟦 In review (both halves done — 7a split from 7b, owner's call) | 2026-12-02 | 2026-12-03 | |
| 8 — Forms backend, leads & email | 🟦 In review (8a + 8b both done) | 2026-12-03 | 2026-12-04 | |
| 9 — Site settings & SEO module | 🟦 In review (9a done — settings module; 9b-1 done — redirects/404/robots/sitemap/IndexNow, closes D-095; 9b-2 done — per-content SEO tab, overview, Defaults, `/api/og`) | 2026-12-04 | 2026-12-07 | |
| 10 — Hardening, performance & QA | 🟦 In review | 2026-12-07 | 2026-12-07 | |
| 11 — Production launch & handover | 🟦 In review (handover docs done; the actual cutover needs the owner's own `HOST-CHECKLIST.md` session) | 2026-12-07 | 2026-12-07 | |

Status legend: ⬜ not started · 🟨 in progress · 🟦 in review · ✅ done

---

## Phase notes

### Phase 0

**Plan:** `.claude/plans/` — approved 2026-11-23. Foundation and walking skeleton: pinned toolchain, strict TS, Tailwind v4 tokens, Prisma 7 + MariaDB adapter, `/api/health`, `proxy.ts`, deploy scripts, CI. No UI design work (that is Phase 1, with the `unslop` skill).

**Done — local (all verified, not assumed):**

- [x] Next.js 16.4.6 app, TypeScript strict, App Router, `src/`, Turbopack, exact-pinned versions, pnpm 12.16.1
- [x] TS strict per `15` §1 — `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`; path alias `@/*`
- [x] ESLint flat config (native, no FlatCompat) + Prettier + Tailwind plugin. All `15` §9 ban rules **verified firing** with a probe file
- [x] Tailwind v4 `@theme` token skeleton from `09` §3 (fonts deliberately deferred to Phase 1)
- [x] Folder structure from `01` §6, with README stubs naming what each module is for and which phase fills it
- [x] `src/env.ts` zod validation + `.env.example`; 5 unit tests pin the fail-loud contract `13` §10 depends on
- [x] Prisma 7: `prisma.config.ts` (filename verified), `prisma-client` generator, MariaDB adapter, `ContentVersion` model, first migration, idempotent seed
- [x] `src/server/db.ts` and `src/server/cache/version.ts` (the `01` §4 / D-005 version-keyed caching primitive)
- [x] `/api/health` → `{ ok, db, dbLatencyMs, version, commit, builtAt, node, uptimeSec }`; 200 up / 503 down
- [x] `src/proxy.ts` — baseline security headers + URL normalisation. CSP deferred to Phase 5 per `14` (D-017)
- [x] `next.config.ts` — `output: "standalone"`, `poweredByHeader: false`, `cacheComponents: true`, `partialPrefetching: true`, custom image loader, `/media/*` rewrite, sharp excluded from tracing
- [x] Vitest (7 tests) + Playwright (4 smoke specs, chromium + mobile-webkit)
- [x] GitHub Actions CI: typecheck, lint, test, build, native-module gate, prod dependency audit, bundle size report
- [x] `deploy/build-cpanel.sh` + `deploy/push-cpanel.sh` + `deploy/htaccess.example` — **run end to end locally**, all three gates pass
- [x] `docs/HOST-CHECKLIST.md` written (host prerequisites + the 10 measurements to record)
- [x] `DECISIONS.md` D-008 … D-017 with actual versions and every verified finding

**Deferred to the first deploy, by owner decision 2026-11-23 (D-019)** — the frontend is being finished first so it can be shown to the client. Phases 1–3 run entirely on fixture data and do not touch the host, so nothing here blocks them:

- [ ] Deploy to the staging subdomain; confirm HTTPS and `/api/health` on the real host
- [ ] `prisma migrate deploy` + `db seed` against the staging database
- [ ] The 10 measurements in `HOST-CHECKLIST.md` §5 → DECISIONS D-020+
- [ ] CI green on `main` (needs the GitHub remote created and pushed)

**Acceptance evidence (local):**

| Criterion | Evidence |
|---|---|
| `typecheck` / `lint` / `test` / `build` clean | `pnpm verify` passes; 7/7 unit tests; zero warnings |
| Standalone boots as Passenger runs it | `node server.js` from `.next/standalone` with env as process vars → "Ready in 0ms" (D-015) |
| `/api/health` reports DB up | `{"ok":true,"db":"up","dbLatencyMs":157}` via `@prisma/adapter-mariadb` → MySQL 8.0.30 |
| Security headers | `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP, `X-Frame-Options: SAMEORIGIN` all present; `x-powered-by` absent |
| URL normalisation | `/Api/Health` → 301 → `/api/health` |
| One `<h1>`, real content in HTML | verified in served HTML |
| No native modules in bundle | build-script gate + CI gate, both pass (after D-012) |
| No secrets in bundle | gate caught Next copying `.env` into standalone (D-013); now stripped and re-verified |
| The real `dist/` artefact boots | `node dist/server.js` with env as process vars → 200 on `/`, `{"ok":true,"db":"up"}`, static CSS 200, correct version + commit (D-018) |
| Responsive + keyboard | e2e asserts no horizontal overflow at 360/768/1280 px and that Tab reaches every interactive element |
| Lint bans actually enforced | probe file triggered all five rules (D-016) |

**Findings that changed the plan:**

1. **TypeScript 7.0.2 is unusable here** — no stable compiler API until 7.1, so typescript-eslint caps at `<6.1.0`. Pinned 6.0.3 (D-009).
2. **`prisma@latest` is `8.0.0-rc.34`** — a release candidate, while `@prisma/client@latest` is 7.10.1. Both pinned to 7.10.1 (D-010).
3. **sharp was being shipped** — a Windows `.node` binary traced into the standalone bundle despite the custom loader. Excluded (D-012).
4. **Next copies `.env` into the standalone output** — would have pushed local dev secrets to the host on the first deploy. Stripped + gated (D-013).
5. **Route segment config is banned under `cacheComponents`** — `export const dynamic` fails the build. Matters from Phase 2 (D-014).
6. **The assembled bundle would not boot** — pnpm's symlinked store means `node_modules/next` is a symlink, and copying it dereferences the link so Node can no longer resolve `@swc/helpers`. Fixed with `nodeLinker: hoisted` (D-018). Found only because Phase 0 boots the real `dist/` artefact rather than trusting the build; on the host it would have been a 503 with an error that looks nothing like its cause.

**Open issues / follow-ups:**

- CSP is a Phase 5 task, not an oversight (D-017).
- Bundle-budget check (`12` §1) is informational in CI until Phase 3, when there are real routes to measure. Next 16's Turbopack build output no longer prints per-route first-load JS, so the Phase 3 gate will need to read `.next/build-manifest.json` rather than parse stdout.
- `reactCompiler` left off: nothing to compile yet, so enabling it now would measure nothing. Re-evaluate in Phase 1 with a before/after build time (`01` §4 asks for this).
- Prettier reformatted `docs/` once before `.prettierignore` covered them. Content verified intact (whitespace and line endings only); tables restored to compact form and `docs/` is now excluded.

### Phase 1

**Plan:** `.claude/plans/` — approved 2026-11-23. Design system and UI foundation: fonts and tokens, all base primitives, icon registry, motion islands, site chrome, and the `/_styleguide` review route. Direction set with the `unslop` skill.

**Direction ("Manifest")**

- **Product.** Mehman Global Services, licensed RL-2337, places skilled and general workers with Gulf and Malaysian employers and gets candidates documented and deployed.
- **Character.** Credible, exact, warm.
- **World.** Logistics paperwork and travel documents — manifests, boarding passes, visa stamps, trade-test certificates, departure boards.
- **Moments.** The route map (Dhaka to Gulf arcs); the manifest strip (deployment figures on ink); the document wall (papers with the one allowed shadow).
- **Signature.** The mono route-code pair (`DAC → DOH`) and the licence number `RL-2337`, used consistently and nowhere decorative.

**Done**

- [x] Fonts and tokens — Archivo (`wdth` axis) + IBM Plex Mono via `next/font`; full `@theme` token set
- [x] Palette taken from the client badge, every pairing contrast-verified (D-020)
- [x] Primitives — Container, Section, Heading, Button/ButtonLink, TextLink, Badge/DataBadge, DataLabel/RouteCode, Rule, Card/PaperCard, Accordion, Tabs, Dialog, Drawer, Lightbox, Breadcrumbs, Pagination, Toast, Field/Input/Textarea/Select/Checkbox/FileInput/ErrorSummary
- [x] Icon registry — 77 curated Phosphor names, regular weight only (D-024), plus `<Icon>` whose type signature requires `label` or `decorative`
- [x] Motion islands — MotionProvider, Reveal, Stagger, CountUp, Marquee (CSS), HeroSlider shell
- [x] Site chrome — Header with services mega-panel, MobileNav drawer, Footer, StickyCtaBar, SkipLink, Logo
- [x] `/_styleguide` route, inside `(site)` so the chrome is reviewable, 404 in production
- [x] `src/lib/` — `cx`, `variants`, `contrast`, `fonts`
- [x] 48 unit tests, 50 e2e tests across chromium and mobile-webkit

**Acceptance evidence**

| Criterion (docs/14) | Evidence |
|---|---|
| Styleguide reviewed, screenshots in PROGRESS | `docs/screenshots/styleguide-{desktop,mobile}.png`, `home-desktop.png` |
| Header/nav fully keyboard accessible | e2e: services panel opens by keyboard, `aria-expanded` toggles, Esc closes |
| Drawer traps focus | e2e: focus never reaches an element behind the dialog; Esc closes and returns focus |
| Reduced motion respected | e2e under `prefers-reduced-motion: reduce`: count-up shows the real figure, no autoplay, pause control withheld |
| **Axe: 0 violations on the styleguide** | e2e, tags `wcag2a/2aa/21a/21aa/22aa` |
| Unslop checklist (`09` section 2) | self-review below |
| `typecheck` / `lint` / `test` / `build` | `pnpm verify` green; prettier clean |
| 360 / 768 / 1280 px | e2e asserts no horizontal overflow at all three |

**Defects the tests caught and fixed**

1. Heading subtitle at **2.03:1** on inverse sections — it used `ink-2` unconditionally.
2. Tinted badges at **4.11–4.30:1** — a 10% tint lightens the surface enough to push the normal brand/accent shade under AA. Added `brand-deep` / `accent-deep`.
3. `ink-3` as specified in `09` section 3 (`#6b7480`) is **4.46:1** and fails. Corrected to `#646c77`.
4. Invalid `<dl>` structure in the stats strip — a `<span>` sibling inside the `dt`/`dd` wrapper.
5. Logo link broke **WCAG 2.5.3 Label in Name** — an `aria-label` that omitted the visible "Licence RL-2337".
6. Pagination **overflowed the viewport by 9px at 360px**.
7. `new Date()` in the footer made every page dynamic under Cache Components — now a `"use cache"` read with `cacheLife("days")`.

**Unslop self-review (`09` section 2)**

| Check | Result |
|---|---|
| No gradients, gradient text, glows, colour blobs | Pass — no gradient anywhere; one shadow token, used only by `PaperCard` |
| No emoji as icons | Pass — one Phosphor set, one weight, one stroke |
| No centred hero with two pill buttons | Pass — left-aligned, radius-sm controls |
| No `rounded-3xl` floating cards | Pass — radius scale stops at 10px, used for media frames only |
| No identical 3-card grids repeated | Pass — styleguide alternates grids, rules, an ink band, a list and a marquee |
| No AI-filler copy | Pass — banned-word list checked; copy is concrete (trades, countries, licence number) |
| Spacing on a 4px scale | Pass — Tailwind scale throughout, no arbitrary one-off values |
| One accent used rarely | Pass — green is the brand; blue is reserved for route arcs and key figures |
| Real numbers in the HTML | Pass — the stats strip is server-rendered; `CountUp` only animates what is already there |
| Motion only transform/opacity | Pass — no animated layout properties; marquee is CSS keyframes |
| Template check | Pass — remove the route codes, licence number and departures-board framing and the design stops making sense for another company |

**Open issues / follow-ups**

- **The public JS budget is breached: `/` is 266 KB gzipped against `12` section 1's 160 KB (D-027).** Motion accounts for ~90 KB of it, to provide a fade-and-rise and a 50 ms stagger. The React + Next baseline alone is ~150 KB, so the budget as written leaves almost no headroom. Three options are laid out in D-027; this needs a decision at the Phase 2 gate before 27 section types are built on top of it.
  Measure again with: build, serve the standalone bundle, then sum the gzipped size of every `/_next/static/*.js` the HTML requests.
- The logo mark is a hand-authored reconstruction — **please ask the client for the original vector** (D-026).
- Imagery is labelled placeholders by decision; real photographs are needed from the client before the Phase 3 client review.
- `HeroSlider` is a shell. It is wired to the `hero-slider` section schema in Phase 2.
- Two e2e tests skip on WebKit, with reasons in the code: Safari leaves links out of the Tab order by default.
- Screenshot capture is opt-in so it does not churn `docs/screenshots` on every run: `pnpm exec playwright test --project=chromium shots`.

### Phase 1b — Home page (unslop run)

**Scope:** the owner asked for a creative, professional home page to show the client. This pulls the first seven section components forward from Phase 2 and the home assembly from Phase 3, built as reusable components so Phase 2 continues rather than rebuilds (D-032).

**Audit before the run:** the chrome was not sloppy — no gradients, glows or emoji, one icon set, quiet neutrals. The problem was absence: the page announced itself as a placeholder, had a dead band filling most of the viewport, and had no visual or moment at all. So this was a build, not a polish.

**Built:** `hero` (with the route map), `stats` (manifest strip), `card-grid` (six services), `process-steps`, `route-network` (departures-board table), `feature-list`, `cta-band`; a `SectionRenderer` over a discriminated union; content in `src/content/fixtures/home.ts`.

**Defects found and fixed during the run:**

1. **Every variant class was being dropped** — `Button`, `Card` and `Badge` had rendered unstyled since Phase 1 because the variants helper let an explicit `undefined` overwrite its defaults. Caught by looking at the page, not by the tests (D-028).
2. **Two sections rendered completely blank** — the services grid and why-us list sat at `opacity: 0` waiting for a viewport-entry animation, so the content was invisible until scrolled to and absent from any capture (D-030).
3. **`brand` on the muted surface is 4.47:1** and fails AA. The contrast test only checked brand against white and `paper`, never against `paper-2`, which is the background of every muted section. Brand-coloured text now uses `brand-deep`, and both surfaces are pinned in the test.
4. **The corridors table's scroll container was not keyboard reachable** — axe `scrollable-region-focusable`, only visible on mobile WebKit.
5. Uppercase tracked interface labels, which the skill bans — resolved by splitting `text-label` (sentence case) from `text-code` (D-029).

**Bundle:** `/` first-load JS went from **266 KB to 236 KB** gzipped by moving `MotionProvider` out of the site layout; Motion is now entirely absent from the home page. What remains is ~210 KB of Next + React baseline and ~25 KB of our own code, which means the 160 KB budget in `12` section 1 is unreachable on this stack and needs revising (D-031).

**Verification:** `pnpm verify` green, 52 unit tests, 64 e2e across chromium and mobile-webkit, **axe zero violations on the home page** as well as the styleguide, no overflow at 360/768/1280, every section asserted present in the server HTML.

**Screenshots:** `docs/screenshots/home-{desktop,mobile}.png`.

**Still outstanding:** three of the four stats are marked "to confirm" pending the client's real figures; the client's logo vector is still needed; real photography is still needed before the remaining 13 home sections in `03` section 3.1 (gallery, testimonials, video, logo wall) can be built.

### Phase 1c — Home page, full inventory and font revision

**Owner feedback:** the page did not read like the reference — no images, and sections missing. Both points were correct.

**What the reference actually is:** analysed it rather than assuming. It is *not* photo-rich — roughly 18 photo slots drawn from 2 distinct files, one background repeated across 17 of them. Its density comes from ~105 logos and the sheer number of image *tiles*. So the gap was tiles and structure, not photography.

**Three separate gaps, only one of them a design problem:**

1. **Missing sections.** 7 of the 20 in `03` section 3.1 were built. Eight further section types added — `rich-split`, `image-card-grid`, `industry-grid`, `logo-wall`, `testimonials`, `video-gallery`, `map-embed`, `contact-panel` — bringing the registry to 15 and the home page to the full inventory (D-035).
2. **No image slots at all.** My error, not a consequence of the no-photography decision. `MediaFrame` and `LogoFrame` now render a designed frame at the correct ratio naming the exact shot required, and swap to the real photograph without reflow (D-034).
3. **Fonts.** Archivo across its width axis read as editorial rather than corporate. Replaced with **Inter**, mono retained, display scale retuned because it had been set for a condensed face (D-033).

**Defect found during the run:** axe failed twice on one root cause — `text-brand` is 4.92:1 on `paper` but **4.46:1 on `paper-2`**, the background of every muted section. The contrast test had never checked that surface. Brand-coloured text now uses `brand-deep` everywhere, and both paper tones are asserted (D-036).

**Also fixed:** the contact panel's `<dl>` nested `dt`/`dd` too deep for `dlitem`; fixtures are now written in the schema's input shape and parsed at module load so zod defaults apply and a malformed section fails the build.

**Verification:** `pnpm verify` green, 52 unit tests, 64 e2e across chromium and mobile-webkit, **axe zero violations on home and styleguide**, no overflow at 360/768/1280, every section asserted present in the server HTML.

**Known intermittent:** the styleguide "no console errors" check has failed twice under parallel load and never in isolation or on repeat. The assertion now prints the captured error text so the next occurrence is diagnosable.

**Outstanding from the client:** photographs (every frame names the shot), partner and sister-concern logos, licence and certificate scans, real figures for the three stats marked "to confirm", and the logo vector.

### Phase 1d — Brand-led redesign

**Owner verdict on the previous pass: "unslop but ugly."** Fair. Restraint had been mistaken for design — the page was beige and grey, the logo's green and blue barely appeared, every section shared one rhythm, and the 2–10px radius scale read as architectural rather than contemporary. The brief: colours tied to the logo section by section, a hero slider, a professional header and footer, modern rather than classic.

**What changed**

- **Brand-led palette (D-037).** Neutrals retinted toward the logo green; a deep green band `#07442a` introduced as a real surface carrying the hero, the corridors table and the footer, so brand colour appears at three points down the page instead of only on buttons. `inverse` now resolves to the band.
- **Modern surfaces (D-037).** Radii 2/4/6/10 → 4/8/12/16/20, cards given a small neutral shadow and a 2px lift on hover, grids moved from 1px hairline gaps to 16–20px gutters. Transform and box-shadow only; no glows, gradients or coloured shadows.
- **Hero slider (D-038).** Three slides, each with a visual that shows something true: the corridors map, a trade-test record drawn in markup, and a deployment ledger with proportional bars. Only slide one carries the `h1`; autoplay is off under reduced motion and there is a real pause control.
- **Header and footer (D-040).** A band-coloured utility strip above the nav with the licence number and direct contact; a closing CTA at the top of the footer so it does a job beyond navigation.

**What the redesign exposed (D-039)**

Moving `inverse` from near-black to the green band broke contrast in two ways no existing test could have caught, because neither surface existed before:

1. `text-paper/50` and `/55` were fine on near-black but land at **3.89–4.42:1** on the band. Raised to `paper/70` (5.31:1) everywhere, and `DataLabel` gained an inverse variant — it had defaulted to `ink-3`, which is 2.01:1 there.
2. **The logo green is only 3.45:1 against the band** — its own brand colour, same hue family. Added `brand-on-band` `#4cc38a` at 5.07:1 for brand-coloured text there.

The rule is now explicit: a brand colour is not one value, it is one per surface.

**Caught while updating the docs:** `src/styleguide/palette.ts` still held the old beige values, so the contrast test was asserting colours the site no longer used — the guard had quietly become fiction. Updated to the shipped palette, which immediately failed two stale assertions written against the old surfaces. Both replaced with assertions that are true now, plus new ones pinning the band's muted-text floor and its accent.

**Verification:** `pnpm verify` green, 57 unit tests, 64 e2e across chromium and mobile-webkit, **axe zero violations on home and styleguide**, no overflow at 360/768/1280.

**Also fixed:** three image cards did not share a baseline, because a card without a tag pushed its heading up. The tag now sits on the image.

### Phase 1e — Photography, motion and the header

**Owner's review** (with screenshots): no images anywhere, no motion, a duplicated CTA band, a table where cards belong, a wordmark in the menu bar that should not be there, and the type looking wrong.

**A real bug sat under the type complaint (D-041).** `tailwind-merge` cannot distinguish a custom `text-*` size from a `text-*` colour, so it treated them as one conflict group and silently deleted one. Measured in the built HTML:

- **20 section eyebrows** rendered without `text-label` — plain small text, not the label style
- **`text-body-lg` appeared 0 times in the whole build** — every section subtitle was at default body size

Wrong since the type scale was introduced, through several commits and two design reviews. No test caught it because the unit tests only exercised `cx` against built-in Tailwind classes. `cx` now registers the project's type scale with `extendTailwindMerge`; after the fix `text-body-lg` 0 → 18 and `text-label` 49 → 95. Tests assert both directions.

**What changed**

- **27 photographs (D-042)**, royalty-free from Pexels, downloaded into `public/img/` — no runtime third-party dependency and no API key. Selected by rendering contact sheets and *looking*: the "industrial worker" query returned eight skincare photos, two candidates were broken files, and the first healthcare pick was an office meeting. All discarded. Every file is listed in `docs/IMAGE-CREDITS.md` with what the client replaces it with.
- **Photographic hero (D-043).** Each slide is a full-bleed photograph under a solid deep-green tint, never a gradient — the tint is what makes it measurable. Computed against a pure-white region: 80% tint gives white 6.31:1 and `paper/85` 4.90:1, so the hero sits at 80% with text raised to `paper/85`; sections using the standard `paper/70` tokens keep 88%, since 80% would put those at 3.90:1. The three slide visuals moved down the page rather than being thrown away.
- **Motion (D-044).** CSS scroll-driven animations — `animation-timeline: view()` behind `@supports`, inside `prefers-reduced-motion: no-preference`. Where unsupported or where reduced motion is set the rule never applies and content is simply visible, which is the fix for what broke D-030. No JavaScript; Motion stays out of the bundle. Two tests pin it, one of which asserts that under reduced motion *every* `[data-reveal]` element is already fully visible.
- **Header (D-045).** Logo mark only, transparent on the hero photograph, gaining its background and hairline past 120px. The utility strip collapses on scroll instead of sitting as a second bar over the image. Submenu fades and rises 6px with a 25ms stagger.
- **Corridors as cards and the duplicate CTA deleted (D-046).** "Where we deploy" is six cards — photograph, then route code, country, cities, trades, year — with the map and ledger above. The closing CTA band repeated the footer CTA almost word for word and is gone. Labels moved to Inter; only real codes stay mono.

**Caught by the checks:** dropping the wordmark left the visible "MGS" drawn in the SVG out of the link's accessible name, which fails WCAG 2.5.3 — a speech-input user says what they see. Axe found it. The parallax layer at `scale(1.12)` pushed the page 22px into horizontal scroll at 360px until the section was clipped.

**Verification:** `pnpm verify` green, 59 unit tests, 64 e2e across chromium and mobile-webkit, **axe zero violations on home and styleguide**, no overflow at 360/768/1280, every image returns 200 with a non-empty or deliberately empty-and-hidden `alt`.

**Outstanding from the client:** photographs to replace all 27 demo images, partner and sister-concern logos, licence and certificate scans, real figures for the three stats marked "to confirm", video clips, and the logo vector.

### Phase 1f — Visible photography, real motion, a shorter page

**Owner's review, seven screenshots.** The hero photographs were invisible under the overlay, the drawn corridor map and ledger were "totally bad", the Head office section showed an empty grey box instead of a map, the testimonials should rotate, several sections needed images or more character, the logo walls were empty, and — explicitly — "framer motion use koro ni".

**That last one was fair, and it was the important one.** Phase 1e chose CSS scroll-driven animation, which **only runs in Chromium**. Safari and Firefox visitors saw no motion at all, so the page genuinely was not animated for much of its audience.

**What changed**

- **Motion, through Motion (D-047).** Entrances, parallax, the carousel and the stats rules run on `motion` 14.14.0 (`LazyMotion` + `domAnimation` + `m.*`, one provider for the public site). The rule that broke this twice is enforced by construction: the server renders nothing hidden, hiding happens only after mount and only below the fold, the first hide is instant, and reduced motion arms nothing. Three e2e cases hold it — reduced motion, scripts disabled, and a full scroll of the page.
- **The hero shows its photograph (D-048).** From `md`, the image is untinted and a scrim darkens only the text column; the right third is the photograph. Below `md` the photograph is a band above a solid text block, because a phone-width hero has no room for both. The hero CTAs are hidden on mobile — the sticky bar already carries those two actions and they cost the picture the only room it had.
- **Corridor map and ledger removed (D-049).** "Where we deploy" is six photo cards.
- **A real Google map (D-050)**, rendered server-side and lazy-loaded, replacing the click-to-load panel.
- **Stats rebuilt on the band (D-051)** with index codes, a rule that draws itself as the figure counts, and the licence closing the row. Service-card icons sit in chips. "Why employers stay" gets the photograph that column was missing. Client feedback rotates, reusing the hero's carousel in a light tone (D-053).
- **Two sections cut (D-051):** "What we mobilise" repeated the service cards; "Where our placements land" repeated the corridor cards directly below it. Sixteen sections now, and services moved from eighth to third.
- **Fourteen logo marks drawn (D-054)** for both walls, with the group sharing one construction.

**What the measurements found**

The hero's contrast is now measured from rendered pixels rather than computed from a tint: the test hides the text, screenshots what is behind it, and finds the lightest pixel under every text box on every slide at 360 and 1280. Building it turned up four bugs in the measurement before it found anything in the page — two coordinate spaces, a `color(srgb …)` read as integers, an element's own hairline inside its own box, and fixed bars painted across a stitched screenshot. It then caught a real regression: with Motion's `animate` and no `initial`, every hero slide shipped opaque and they stacked until hydration.

**Also caught:** axe found the corridor cards at **4.43:1** on WebKit — the `paper/5` card wash lifts the band to a surface where the route code no longer clears 4.5; the cards are darker than the band now. The stats' "to confirm" pill measured **1.98:1** once it moved onto the band, so a band-safe amber was added and pinned. The logo marks first rendered as dingbats because the SVG named Inter and a font of that name on this machine is a symbol set. And the review screenshots were understating the page: a full-page capture resizes the viewport instead of scrolling, so lazy images below the fold were never requested — the capture reads the page to the bottom first now.

**Correction to Phase 1e:** that entry and D-045 say the header is transparent over the hero and solidifies on scroll. It is not — the shipped header is `sticky` with a paper background at all times, and the hero begins below it. The mark-only logo, the collapsing utility strip, the animated submenu and the WCAG 2.5.3 fix are all real; the transparent overlay was never implemented and is not attempted here, because taking the header out of flow affects every page.

**Cost:** first-load JS **240.0 → 279.2 KB gzipped (+39.2 KB)** for Motion, measured from the scripts the prerendered page references. More than `domAnimation` alone suggests, and the real price of the request. The 160 KB budget in `12` was already unreachable — Next and React are ~210 KB between them — and the doc now says so instead of implying it is achievable.

**Verification:** `pnpm verify` green, 60 unit tests, **78 e2e** across chromium and mobile-webkit (2 skipped for documented WebKit link-tab-order behaviour), **axe zero violations** on home and styleguide, hero contrast measured on all three slides at both widths, no overflow at 360/768/1280.

**Outstanding from the client:** photographs to replace all 25 demo images, real partner and sister-concern logos to replace the 14 drawn marks, licence and certificate scans, real figures for the three stats marked "to confirm", video clips, the logo vector, and the real office address for the map.

### Phase 2 — Section library & content contract

**Goal (`14`):** every section type from `04 §3` built with schema, fields descriptor, defaults and fixtures, read through a typed content contract so Phase 4 can swap fixtures for the database without touching the UI.

Two decisions were taken with the owner before any code: **align to the documented contract now** rather than carry Phase 1's simplified shape into twenty more pages, and **write full placeholder copy** rather than structural stubs. Both cost more today and both were right.

**The contract**

`ContentSource` exactly as `01 §3` specifies, with a fixture implementation and a `CONTENT_SOURCE` switch that names Phase 4 rather than quietly returning empty data. Every read takes a version, so Phase 4's cache keys change on publish and no call site has to be retrofitted.

Links are the part that matters: internal destinations are stored as **ids** and resolved to a path at render time, so renaming a slug cannot leave a dead link behind. An unknown id throws at build; `href: "#"` is rejected at parse time. A popup link carries the real page as its href, so a CTA works before hydration and in a new tab.

**The 27 types**

Each owns a folder — schema, fields, defaults, render — and a registry line. Thirteen were new: rich-text, mission-vision, leader-message, faq, offices, image-gallery, anchor-nav, document-gallery, pull-quote, related-services, blog-feed, form-embed, spacer-divider.

Three Phase 1 types were folded into the catalogue's variants, which is what they always were (D-055): `hero` → `page-hero`, and `image-card-grid` and `industry-grid` → `card-grid` variants. One card, one schema, one editor instead of three.

The envelope gained `variant`, `anchor` and `isVisible`, so an editor can hide a section without deleting what is in it and `anchor-nav` has something to point at.

**Three things that will matter later**

- `fields.ts` beside every schema. Nothing renders them until Phase 7, but a descriptor naming a key the schema does not have is how a generated editor silently loses a field — so a drift test checks all 27, and it was proven by introducing `items[].quesiton` and watching it fail.
- The registry deliberately holds no `Render` (D-056): rendering goes through an exhaustive switch, which makes an unhandled type a compile error instead of a blank band.
- Contact details and offices live in settings, not in section data (D-057). A phone number written down four times gets changed in three.

**Eighteen pages**

Every route from `03 §1` has its sections and its copy, written for this company (D-058). The forms render a frame that says they go live in Phase 8 rather than showing inputs that discard what is typed into them; the privacy and terms pages describe what this build actually does and are labelled on screen as pending legal review.

Navigation moved out of the hand-written `nav-data` and into the menus fixture, resolved once on the server and handed to the chrome, so there is no second copy of the menu.

**Verification**

`pnpm verify` green. **170 unit tests**, **86 e2e** across chromium and mobile-webkit (2 skipped for documented WebKit link-tab-order behaviour), prettier clean.

- **100% coverage of `src/sections/**/schema.ts`**, enforced in `vitest.config.mts` — proven by adding an unexercised schema file and watching the build refuse it
- `/_styleguide/sections` renders all 27 types in all 50 variants from their own defaults, with **axe zero violations** and no overflow at 360 or 1280
- fixture integrity is asserted, not reviewed: every section parses, every link resolves, every `anchor-nav` target exists on its own page, anchors are unique, and every `/img/...` path exists on disk — that last test was written after two pages were found pointing at a photograph deleted in the previous commit
- the home page still passes everything Phase 1 earned: hero contrast measured on all three slides at 360 and 1280, nothing stuck hidden, axe clean

**What is deliberately not done here:** nothing routes to the seventeen new pages yet. `[[...slug]]`, the templates, breadcrumbs, the blog and the real forms are Phase 3's first tasks, so until then only `/` renders and the menus link to paths that 404.

**Outstanding from the client:** photographs to replace the 25 demo images, real logos for the 14 drawn marks, licence and certificate scans for the six document placeholders, real figures for everything marked "to confirm", video clips, the logo vector, the real office addresses, and legal review of the privacy and terms pages.

### Phase 3 — Public pages (frontend complete)

**Goal (`14`):** every page in `03 §1` reachable and rendering from the content contract, with SEO, the blog and the six forms — the last phase before the backend.

**Five commits:** routes and templates · SEO and structured data · blog · forms and popups · form completion and the bundle fix.

**Routing.** One `[[...slug]]` resolver replaced the hand-written home route, so eighteen pages share one code path; `src/app/(site)/page.tsx` was deleted rather than left as a second way to render `/`. Templates decide chrome only — `standard` adds breadcrumbs, `service` adds an automatic "other services" rail when the page has not placed one, `form` is bare, `home` has no breadcrumb. Breadcrumbs walk stored `parentId` values, because the public URLs are flat and the trail cannot be recovered from a path.

**SEO.** Typed JSON-LD builders per `08 §A4`, emitted as one `@graph` per page with `@id` cross-references: `Organization`/`EmploymentAgency` and `WebSite` everywhere, `BreadcrumbList` off the home page, `Service`, `FAQPage`, `ContactPage` + a `LocalBusiness` per office, `AboutPage`, `BlogPosting`. **No `Review` markup anywhere** — all 26 sitemap URLs were checked for it, and for exactly one JSON-LD block each. `metadataBase` was missing, so every canonical and OG URL was being emitted relative; it is set now.

**Forms.** One zod schema per form in `src/forms/schemas.ts`, shared by the browser today and by Phase 8's Server Actions later. Submission is a stub **and says so on screen** — a form that looks like it sent and did not is worse than one that admits it. The Job Order form is five steps with repeatable rows, a live total, per-step validation and a `sessionStorage` draft that never holds files.

**Six bugs worth recording, all found by measurement rather than by looking:**

- **330 KB on every route.** `form-embed` imported the CV form statically, so react-hook-form shipped with `/privacy-policy`. Routing it through a `next/dynamic` loader dropped first-load JS to **285.7 KB**.
- **zod in every bundle.** `popupProps` sat in `nav-data.ts` beside the link schema, which pulled zod into every client bundle — 316 KB before it moved to its own file. Both leaks now have an e2e guard that was proven to fail by pointing it at a page that does have a form.
- **The popups never opened.** `PopupHost` listened in the bubble phase, after Next's `<Link>` had already preventDefaulted the click. It listens on `window` in the capture phase now.
- **Job order step 2 was impassable.** `z.enum(...).optional()` rejects `""`, which is exactly what an untouched `<select>` submits, so the only person it blocked was the one who skipped the optional field.
- **The form submitted mid-click on Continue.** React reused one DOM node for both buttons and flipped `type` to `submit` between the mousedown and the click. Distinct `key`s fixed it.
- **Pre-hydration submits leaked PII into the URL.** Without scripts the form submitted natively as `GET`, putting a name and email in the address bar. Submit buttons ship `disabled` and enable on hydration; an e2e case with JavaScript off holds it.

**Measured, not claimed**

| Page (Lighthouse mobile, median of 3 clean runs, installed Chrome) | Perf | A11y | Best practices | SEO |
|---|---|---|---|---|
| Home | **64** | 100 | 100 | 69 |
| Overseas recruitment | **86** | 100 | 100 | 69 |
| Blog post | **85** | 100 | 100 | 69 |
| Contact | **97** | 100 | 100 | 66 |

**The ≥ 95 acceptance criterion is not met on three of the four pages.** R2 in the approved plan said the number would be reported rather than the test tuned, so: home is 31 points short. Its LCP is **7.7 s** with FCP at 1.1 s — the gap is 490 ms of element render delay plus **571 KiB of oversized photographs** that Lighthouse reports as recoverable. TBT is 475 ms on home against 103 ms on contact, which is the hero carousel and the sections below it hydrating. The only non-performance audit failing anywhere is `is-crawlable`, and it is correct: robots is staging-noindex until Phase 11.

This is a photography and JS problem, not a structural one, and the fix is image variants (Phase 4's media library) plus fewer hydrated islands above the fold. Phase 3.5 touches both and re-measures.

**Other numbers:** first-load JS **285.7 KB** gzipped on page routes, 277.1 KB on blog. **254 unit tests, 236 e2e** (2 skipped for documented WebKit link-tab-order behaviour) across chromium and mobile-webkit, prettier clean, `pnpm verify` green.

**Verification:** every route visited by a test rather than by hand — 200, exactly one `h1`, no console errors, **axe clean on all eighteen pages plus the three blog routes**, no overflow at 360 / 768 / 1280 / 1536, no link pointing at `#`. Popups open by link and by hash, trap focus and return it. The Job Order form refuses to advance past an invalid step, totals its rows, keeps its data across a reload and keeps files out of the draft.

**What this phase did not do:** make the site look good. The owner's review of the finished pages was that the design is ugly and reads as AI-made, which is what Phase 3.5 addresses.

**Outstanding from the client:** unchanged — photographs for the 25 demo images, real logos, licence and certificate scans, real figures for everything marked "to confirm", video clips, the logo vector, the real office addresses, and legal review of the privacy and terms pages.

### Phase 3.5 / 3.6 — Design pass

**Why:** the owner's review of the finished public site was that it is ugly and reads as AI-made — "modern design hobe, professional, but AI vibe jeno na thake". Part way through the work he supplied two captures of the VikingLab "Recrute" staffing template and asked for that look, top to bottom, with our sections and their order unchanged. Nothing is copied from them: no text, no image, no icon, no line of code, the same rule the project applies to amcoenterprise.com.

**Phase 3.5 — the things he named, one at a time**

| Complaint | What it actually was |
|---|---|
| Reads as AI-made | **Inter**, the default typeface of nearly every AI-generated site. Replaced by IBM Plex Sans beside the Plex Mono already carrying licence numbers (D-065) |
| Everything is green | Every neutral was tinted toward the logo green (D-037), so with seven deep-green bands the band stopped reading as an event. Paper, ink and the hairline are near-neutral now and the band is the only green surface (D-066) |
| Every section looks the same | Three sections were rendering the same bordered card in a three-column grid. Five variants became five shapes (D-075) |
| The page never ends | 12,089 px desktop, **20,724 px mobile** — 53 phone screens. Sixteen sections became twelve, each cut with a reason (D-068), and section spacing gained four steps instead of one (D-067) |
| The hero jumps | Literal: the active slide was the only one in flow, so a longer headline made the hero taller. Slides share one grid cell now (D-069) |
| The hero is not responsive | Two heroes with a hard switch at 768px, where the text column was still 576px wide and the photograph had nothing left. One layout now, with the scrim adapting instead (D-071) |
| The footer is ugly | Four equal columns of 13px links at 70% opacity with the address hand-written into it. Rebuilt around one identity block, address from settings, legal links added (D-074) |
| Testimonials should slide | Three cards on a natively scrolling, snapping track (D-073) |

**Phase 3.6 — the reference vocabulary**

Six devices, built once and inherited by every section (D-078): the pill eyebrow, the icon chip, the photo caption (a photograph with a solid brand block across its corner), round controls, the step tag, and cards with a small shadow on a tinted band. Then the two pieces of real overlap: the **header floats on the hero photograph** and solidifies past it, decided in CSS by the document rather than by the component (D-079); and the **stat cards straddle the hero's foot** from `lg` up, lifted with a negative margin because the cards still have to size the section they are in (D-080).

**Three things in the references deliberately not built**, each flagged rather than dropped quietly:

- **No five-star ratings.** They sit on every quote in both captures. Ours are placeholder quotes nobody has rated, and `08 §A4` records that marking self-hosted testimonials as reviews breaks Google's guidelines.
- **No second accent colour.** Their lift comes from one bold orange; brand green does the same job without adding a colour that is not on the licence badge.
- **No closing accent band.** Theirs is a newsletter signup we do not have, and recolouring the footer's call to action to brand green would put a green primary button on a green band.

**What this reversed, on the owner's instruction:** `09 §2` banned soft-shadowed cards and icon-in-a-pastel-circle grids, and `09 §8` banned parallax outright. All three are in the references. They go in with the edges the bans were about kept — radius 16 not 24, a small neutral shadow, no lift on hover, the chip on three kinds of card rather than all 27 sections, and parallax on photographs only, never on text.

**Eight bugs this pass found, every one by a test or a measurement rather than by looking**

- `Container` silently dropped the `data-header-inner` attribute the floating-bar CSS addresses, and **TypeScript does not flag a hyphenated attribute passed to a component** — so the bar did nothing at all until a screenshot showed it.
- `Section` painted the dark band over a background photograph whatever the theme was. Invisible while every section with a photograph was also inverse; immediately visible once the process steps moved onto a light theme (D-077).
- The `numbered` variant's large figure was set in the hairline colour and failed contrast on three pages.
- The photo caption's route code was white at 85% and measured **4.24:1** on brand green.
- The caption link carried an `aria-label` that did not contain its own visible text — the WCAG 2.5.3 failure the logo had once already.
- A paper card inside an inverse section turned paper-on-paper, because the theme selector matches **any** ancestor. `IconChip` takes an explicit tone now.
- `dt` and `dd` nested one level too deep failed `dlitem` and `definition-list` on five pages — the exact failure the comment three lines above it warns about.
- Deepening the stat-card overlap put the slider rail straight on top of the licence badges.

**Measured**

- **First-load JS: 286.8 KB** gzipped on page routes, 277.2 KB on the blog index. The whole reference pass — the track carousel, the parallax frame and the shared slider controls — cost **1.1 KB**.
- Home page height: **12,089 → 9,956 px** desktop and **20,724 → 17,288 px** on a phone.

**Lighthouse mobile**, median of three clean runs against the standalone build in installed Chrome, default mobile config (simulated slow 4G, 4× CPU) — the same four pages Phase 3 measured:

| Page | Perf before | Perf after | LCP before → after | TBT before → after |
|---|---|---|---|---|
| Home | 64 | **62** | 7.7 s → 7.4 s | 475 ms → 520 ms |
| Overseas recruitment | 86 | **89** | 3.8 s → 3.7 s | 177 ms → 70 ms |
| Blog post | 85 | **88** | 4.0 s → 3.8 s | 169 ms → 120 ms |
| Contact | 97 | **96** | 1.9 s → 2.1 s | 118 ms → 110 ms |

Accessibility **100** and best practices **100** on all four, before and after. SEO stays 69 / 66 because `is-crawlable` fails, which is correct: robots is staging-noindex until Phase 11.

So the redesign cost nothing measurable: two points on home, three gained on each interior page, inside the run-to-run spread. **Home is still 33 points short of the ≥ 95 criterion**, for the same two reasons Phase 3 recorded — the photography is unprocessed, and the hero plus the sections under it put ~520 ms of work on the main thread. Neither is a design problem and neither is fixed here; image variants arrive with the media library in Phase 4.

A warning about the method, because it nearly went in wrong: a first attempt reported home at **94** with accessibility 97. Those numbers came from runs where Chrome never reached the page — the server was not listening and Lighthouse scored an interstitial. A run that does not check the server responded first is a run that will happily invent an improvement.

**Verification:** `pnpm verify` green, prettier clean. **254 unit tests, 256 e2e** across chromium and mobile-webkit (2 skipped for documented WebKit link-tab-order behaviour). Axe clean on all eighteen pages plus the three blog routes, no overflow at 360 / 768 / 1280 / 1536, nothing blank with JavaScript disabled, and the bundle guard still refuses zod or react-hook-form on a page without a form.

Five new e2e cases, each written to fail against the code before it changed: the hero's height is identical on all three slides; the floating header never covers the hero copy, and is not transparent on a page without a hero; the stat cards overlap at `lg`, do **not** overlap below it, and never cover the slide copy, the slider rail or the licence badges; the testimonial track shows three cards at 1280, two at 768 and one at 360 with every quote reachable by the control; and every string in the footer clears AA against the surface actually behind it.

That last one is worth keeping: Chrome reports a Tailwind v4 translucent colour as `oklab(0.99 -0.0003 0.0012 / 0.75)`, and reading those channels as 0-255 made the whole footer look like it failed at 1.72:1. The test paints the backdrop and the text onto a 1×1 canvas and reads the pixel back, so the browser does the colour maths instead of this repo keeping a second, worse colour engine.

**Outstanding from the client:** unchanged — photographs for the demo images, real logos, licence and certificate scans, real figures for everything marked "to confirm", video clips, the logo vector, the office addresses, legal review of privacy and terms, and now also the company-profile PDF the footer's document card is waiting on.

---

## Phase 4 — Database, data layer and seed · done 2026-11-30

**Nothing new on screen, which is the point.** The site reads from MySQL instead of TypeScript files, and the proof is that the Phase 3 e2e suite passes against the database unchanged.

**What exists now**

- `prisma/schema.prisma` — 31 tables from docs/05 section 2, all of them, not only the ones this phase uses: users, roles, sessions and auth tokens; pages, sections and revisions; posts, categories and tags; menus; media and private files; SEO meta, redirects and the 404 log; settings; leads and the email log. Two migrations, both applied and both run against an empty database.
- `prisma/seed.ts` — the fixtures become rows. Idempotent: run twice, the counts are identical (pages 18, sections 111, revisions 18, menu items 32, posts 4, media 4, SEO 22, roles 6). Every section is parsed through the same zod schema the editor will use, so a drifted fixture fails the seed instead of reaching the database. Links stored as fixture ids are remapped to real ids and the seed throws if one survives.
- **No Super Admin.** Creating a user needs password hashing, which is Phase 5. A row with no usable password is a row someone would later wonder about.
- `src/content/sources/database.ts` — the ten contract methods as cached loaders, `"use cache"` + `cacheTag()` + `cacheLife("max")`, keyed by the content version. Not one page changed: the contract was built for this in Phase 1.
- `src/server/storage/` + `src/app/api/media/[...path]/route.server.ts` — files under `STORAGE_DIR`, served with a year-long immutable cache, `ETag`, `304` on both validators, an extension whitelist and a CSP sandbox on SVGs.

**Six bugs this phase found, and what found each**

| Found by | What |
|---|---|
| The build | `Date.now()` in the version memo — Cache Components refuses a clock read during a prerender. Fixed by stating the read belongs to a request (D-091). |
| The build | A new Prisma client, with its own pool of 5, on **every property access** — the dev-only memo guard meant the production build leaked a pool per query across seven workers (D-090). |
| The build | A warning that `resolve(process.cwd(), dir)` traces **the whole project** into the standalone output. Easy to scroll past; would have multiplied the deploy bundle. |
| The e2e suite | Every unknown URL answered **200**. `src/app/_404/` was never a route at all — an underscore prefix makes a folder private — so the proxy's rewrite fell through to the catch-all, which had been quietly getting away with it on fixtures (D-092). |
| Reading the proxy while fixing that | `/.env`, `/db-backup.sql` and `/.git/config` all answered 200, because any path with a dot in it was treated as a file in `public/`. Nothing leaked; a scanner was told every name it guessed exists. |
| The fixture-versus-database comparison | Three things the fixtures rendered and the database did not: post covers, the per-post byline, and the editorial order of the blog filter chips (D-094). None of them had a test. |

**Measured**

- **A changed row is invisible until the version is bumped, and appears 5 s after it.** Baseline, then a `JSON_SET` on a settings row: unchanged after 1 s and after 8 s; version bumped; the new value on screen 5 s later. That is D-005's window, measured rather than assumed.
- **Eight pages rendered from the database are identical to the same eight from fixtures** — home, about, overseas recruitment, contact, gallery, blog index, a post and a category — compared on visible text after the three defects above were fixed. Zero differing lines.
- `/api/media/[...path]`: 200 with `image/jpeg` and `public, max-age=31536000, immutable`, 304 on `If-None-Match`, 404 for a missing file, a traversal attempt and a non-whitelisted extension.
- The static zip still builds with `DB_HOST` and friends unset: **262 files, 4.8 MB, verified**. That is the check that the lazy client and the export aliases actually work, not an afterthought for Phase 11.

**Verification:** `pnpm verify` green. **285 unit tests** (+23 for the storage service, all of them attempts to get out of the media folder) and **264 e2e** on chromium and mobile-webkit, passing on `CONTENT_SOURCE=database` *and* on `fixtures`, 2 skipped as before. `prisma migrate deploy` + `pnpm db:seed` clean against an empty database, twice.

Four e2e cases are new, two of them written to fail first: an unknown path answers 404 on the **first** request, with no warm-up; and a guessed filename answers 404 rather than 200, while the files that are real still answer 200.

**Not delivered: redirects and the 404 log.** The plan put both in the catch-all. Neither can live there — the proxy answers unknown paths before any route runs, and a route cannot set a 404 status at all, which is why `/_404` exists. The tables are in the schema; the lookup is Phase 9, with the redirect manager and the 404 monitor it belongs to. Phase 7 must still record the old path when a slug changes, so there is something to serve when the mechanism lands. Reasoning and the two candidate mechanisms: D-095.

**Also carried forward:** public pages are now rendered per request from cached data rather than served as prerendered HTML (D-091). Correct, and measured, but it puts a React render on every request. Caching the rendered body as well, keyed by path and version, is a Phase 11 performance item.

**Outstanding from the client:** unchanged — photographs for the demo images, real logos, licence and certificate scans, real figures for everything marked "to confirm", video clips, the logo vector, the office addresses, legal review of privacy and terms, and the company-profile PDF the footer's document card is waiting on.

---

## Phase 5 — Authentication, RBAC & security core · done 2026-12-01

**One screen to show and the whole admin standing on it.** A sign-in that works, and underneath it the shape every mutation in Phases 6 to 9 will take: `requireUser` → `requirePermission` → zod → service → audit, enforced once in `createAction()` instead of remembered forty times.

**What exists now**

| | |
|---|---|
| scrypt at N=32768 r=8 p=3, parameters stored with the hash, upgrade-on-login | `src/server/auth/scrypt.ts` |
| AES-256-GCM for secrets at rest, versioned `v1:iv:tag:ct` | `src/server/security/crypto.ts` |
| Fixed-window rate limiting in MySQL, one atomic statement | `src/server/security/rate-limit.ts` |
| Account lockout: 5 failures → 15 min, doubling to a 24 h ceiling | `src/server/auth/lockout.ts` |
| Sessions: opaque token, only its sha256 stored, idle + absolute timeouts | `src/server/auth/session.ts` |
| `getSession` / `requireUser` / `requireFullSession` / `requirePermission` / `can` | `src/server/auth/guards.ts` |
| The three escalation rules | `src/server/rbac/roles.ts` |
| One audit writer, redacting by field name | `src/server/services/audit.ts` |
| `createAction()` and `Result<T>` | `src/server/actions/create-action.ts`, `src/lib/result.ts` |
| TOTP, ten recovery codes, enforcement switch (off) | `src/server/auth/totp.ts`, `src/server/settings/security.ts` |
| Reset and invite tokens, single use, 30 min / 72 h | `src/server/auth/tokens.ts` |
| nodemailer over settings-held SMTP, falling back to stderr | `src/server/mail/` |
| Login, logout, forgot, reset, accept-invite, forced first change, 2FA | `src/app/(admin)/` |
| Admin redirect + two CSP profiles | `src/proxy.ts` |

**Seven bugs this phase found, and what found each**

| Found by | What |
|---|---|
| A test written first | **`safeNextPath` was letting three open redirects through**, and the login page was about to depend on it: `/\evil.example`, `/\/evil.example` and `/..//evil.example` all begin with one slash and all land on another origin. The check is the URL parser's now, not a list of spellings. |
| The e2e suite | **A nested anchor.** The auth sheet wrapped `Logo` — itself a link — in another one. Invalid HTML, so the parser hoists the inner anchor out, the DOM stops matching React's, hydration dies with #418, and the submit button does nothing at all. |
| The e2e suite, on the iPhone profile | **Input lost to hydration.** The forms read their values in a submit handler, and the server received an *empty email* every run: hydration landed between the two fills. They are real form actions now, so the browser owns the values. (The claim in that commit that they therefore "work with no JavaScript at all" was too strong, and D-102 corrects it: they are *safe* without JavaScript — the server still refuses — but the message is not rendered.) |
| The e2e suite | **A reset link spent before it was used.** One password that failed the policy burnt the token and cost another email. It is peeked at first and spent only once there is a password to set. |
| The e2e suite | Fourteen mobile-webkit failures and zero on chromium, from `upgrade-insecure-requests`: WebKit applies it on `127.0.0.1`, Chromium exempts the loopback, so every script was upgraded to a port nothing listened on. The symptom was a dialog that would not open. |
| A POST counter added to a test | **Four session rows from one request** — which turned out to be two Playwright projects signing in as the same account at the same time, not a double submit. Each project has its own accounts now. |
| Reading the output of `pnpm add` | `nodemailer` was pinned as `^10.6.1` despite `.npmrc` saying `save-exact=true`: pnpm 12 reads that from `pnpm-workspace.yaml`, the same move it made with `nodeLinker`. |

**Measured**

- **Constant-time failure, verified:** an unknown address and a known one with the wrong password answer in **885 ms and 893 ms** — 8 ms apart, under 1%.
  Two earlier attempts at this measurement were themselves wrong and both were redone. The first compared a cold process against a warm one (2,038 ms against 922) because the dummy hash was built lazily; it is a constant now, so the first attempt in a process costs exactly what the rest do. The second compared a *locked* account against an unlocked one, where the lock short-circuits before any hashing happens.
- **Admin routes answer a redirect with no cookie**, asked for directly rather than clicked to: `/admin` and `/admin/password` → `/admin/login?next=…`, with the off-site `?next=` dropped.
- **The session cookie is HttpOnly, `Path=/`, `SameSite=lax`**, and the database holds `sha256(token)` and not the token — checked against the raw column, not through Prisma.
- The static zip still builds with no database: **262 files, 4.8 MB, verified**, and no `/admin` path in it.

**Verification:** `pnpm verify` green, prettier clean. **349 unit tests** (+64: crypto, hashing, scrypt, the policy, window arithmetic, lock doubling, RBAC escalation, `createAction`) and **298 e2e on the database / 316 on fixtures**, two projects, 2 skipped as before.

Of the `createAction` tests, every access and validation case asserts **that the handler did not run** — not merely that the caller got an error. An action that rejects the response after writing the row has already written the row.

`playwright.config.ts` raised the per-test timeout from 30 s to 45 s. Several specs deliberately wait — 1.5 s to prove a slideshow does *not* advance, then a settle loop per control press — and the thirty new browser tests plus a database write before each were enough to tip the slowest of them over on emulated mobile WebKit. Two full runs before the change each had 293 passing and one timing out, a different one each time. Every assertion still gives up after 10 s, so a page that never loads fails as fast as it did.

**Not delivered, and why**

- **A forbidden action called directly has no e2e test.** Phase 5 has no permission-gated action to call — the auth actions are deliberately outside `createAction`, since they are what you call when nobody knows who you are. The four unit tests covering unauthorised / forbidden / invalid / thrown each prove the handler did not run, and the end-to-end version belongs in Phase 6 with the first real action.
- **The external header scan** docs/14 asks for needs a public URL and there is not one yet. It stays Phase 11's acceptance rather than being ticked off here.
- Reset and invite emails print to stderr until Phase 9 adds the SMTP screen — the owner's decision. The link works; it has to be copied out of the log.

**Found after the phase was committed, by the owner running `pnpm dev`:** the CSP made the dev server reload the page endlessly — Turbopack evaluates modules with `eval`, which the production policy does not allow, so the hot-reload client could never finish and kept trying. Development now gets its own relaxed policy and production is untouched (D-101). The same pass found that `instant = false` on a layout does not cover a page's own data access, which had been logging a console error on every admin page in development and nothing in production.

**Decisions:** D-096 (2FA off by default) · D-097 (two CSP profiles, and `upgrade-insecure-requests` only over https) · D-098 (the cookie name follows the scheme) · D-099 (the suite needs MySQL; the rate limiter's counting is covered end to end, not by a unit test) · D-100 (three modules without the `server-only` guard, each named) · D-101 (a separate development CSP, and `instant` declared per page) · D-102 (the admin forms are safe without JavaScript, not usable without it) · D-103 (the password policy runs in the browser and names the word it refuses).

**Outstanding from the client:** unchanged — photographs for the demo images, real logos, licence and certificate scans, real figures for everything marked "to confirm", video clips, the logo vector, the office addresses, legal review of privacy and terms, and the company-profile PDF the footer's document card is waiting on. New: the email address the first admin account should use (`ADMIN_EMAIL` before seeding; it is `admin@mehmanglobal.com` otherwise) and SMTP details when Phase 9 arrives.

---

## Phase 6 — Admin shell, dashboard home, users & media · done 2026-12-01

**The dashboard the owner asked for.** A sidebar, a top bar, four working modules behind it, and a home screen that shows what is actually in the database rather than a mock-up of what Phase 8 will eventually put there.

**Agreed with the owner before the phase started:** core first, polish after. The shell, the four modules and `/admin/profile` landed now; the command palette, the media "where-used" index, file replace and bulk delete are a short Phase 6.5 rather than holding this one up. Built with three agents in parallel, one per module, against a shared foundation (the shell, the table primitive, the audit log as a worked example) landed first so none of them had to invent the same thing differently.

**What exists now**

| | |
|---|---|
| Collapsible sidebar filtered by permission, top bar, account menu | `src/components/admin/AdminNav.tsx`, `UserMenu.tsx`, the `(shell)` route group |
| A link-based, no-JavaScript `DataTable` | `src/components/admin/DataTable.tsx` |
| `/admin/users`: list, invite, suspend, reactivate, reset 2FA, force logout | `src/server/repositories/services/users.ts`, `src/actions/users.ts` |
| `/admin/roles`: the permission matrix, grouped by module, Super Admin read-only | same module |
| `/admin/media`: browser-resized upload (WebP, 4 widths, blur placeholder), alt text, delete | `src/lib/image-pipeline.ts`, `src/server/repositories/services/media.ts` |
| `/admin/audit-log`: filterable, read-only, permanently | `src/server/repositories/audit.ts` (Stage 1's worked example) |
| `/admin` (dashboard home): real content counts, needs-attention, last ten audit events | `src/server/repositories/dashboard.ts` |
| `/admin/profile`: name, 2FA state, active sessions with per-session and everywhere-else sign-out | `src/app/(admin)/admin/(shell)/profile/`, `src/actions/profile.ts` |
| `forbidden()` / `requireScreen()`: a real 403 screen for a page a role may not open | `src/server/auth/guards.ts`, `forbidden.tsx` (D-105) |
| `publishContent()`: bump the version, then revalidate — the thing nothing called until media needed it | `src/server/cache/publish.ts` |

**Two libraries installed and then removed, on evidence rather than the plan.** TanStack Table and date-fns were both on docs/02's "install when the phase that needs it arrives" list; measured against what this phase actually does, neither earned its place. TanStack's value is client-side sorting/filtering/pagination, and every list here does all three on the server — what is left without it is a `<table>` whose headers are links, smaller, URL-shareable, and workable with no JavaScript at all. date-fns was wanted for one relative-time string; `formatDistanceToNow` says "about 2 hours", vaguer than the figure deserves, and the replacement is fifteen lines. `image-size` stayed, for the one thing it is actually needed for. Recorded in D-104 so the next phase does not re-litigate it from the plan alone.

**Seven bugs found integrating three agents' work into one suite, each with a clear root cause:**

| Found by | What |
|---|---|
| The e2e suite, every run | **A signed-in Viewer hitting a page they may not open answered 200.** `requirePermission` throws, and a page has nobody to catch it; the shell streams before the page's own check runs, so the error boundary's 200 slipped through exactly the way D-092 already named for `notFound()`. Fixed with `forbidden()` and a real screen — the status stays 200 for the same structural reason, which is now written down rather than rediscovered (D-105). |
| The e2e suite, intermittently, changing which test failed each run | **The shared e2e database pool was a singleton per worker, not per spec file.** Five files sharing one module for the first time meant whichever file's `afterAll` closed the pool first broke every later file scheduled onto the same worker — `SqlError: pool is closed`, fast and non-deterministic. Made lazy and self-healing (D-106). |
| A full local run with every CPU core in play | Three tests failed, each in a different run, each passing cleanly standalone — the signature of resource contention, not logic. Confirmed by running the whole suite at `--workers=4`: fully green, 376 passed and 0 failed, on both `fixtures` and the database. |
| The same full run | One genuinely non-deterministic test: a figure-matching dashboard check that already brackets a globally-shared count between a before- and after-read, exceeded exactly once by real concurrent file I/O from the media tests. The test's own design was already correct for what it is testing; recorded as inherent to asserting a global total under full parallelism, not fixed further (D-107). |
| A selector ambiguity | A media detail-panel test matched both its own heading and a closed delete-confirmation dialog's description, since the dialog lives inside the panel rather than portalled out of it. Narrowed to the heading role. |
| A cross-process filesystem check | A delete test asserted a file's absence in the instant the dialog closed; the server fully awaits the delete before answering, but a second process's `stat` of a just-unlinked file briefly still reported it present under load on this machine. Polled, like the database check two lines above it already was. |
| A row-lookup assumption | Two `users.spec.ts` tests assumed their own account would be on the unfiltered first page of the Users list — true until enough spec files existed for forty-plus "E2E Super"/"E2E Viewer" rows, tied on name, to span more than one page. Fixed by filtering to the test's own scope, which is also the more correct way to find one account. |

**Measured:**

- **Twenty large photos** (2000×1500, ~3 MP each, 23 MB of source bytes total) uploaded in one batch through the real browser-side pipeline: **12.2 seconds, 20 of 20 stored, zero failures**, the server answering `/api/health` as 200 immediately after. docs/14's acceptance line for this phase named exactly this and no existing test covered it — measured once, by hand, rather than left as an assumption the architecture happened to make likely.
- `pnpm verify` green, prettier clean, static zip still builds with no database and still carries no `/admin` path (262 files, 4.8 MB, verified).
- **442 unit tests** (+93 this phase) and **376 e2e tests** (+~130) passing on both content sources at `--workers=4` with zero failures — the real acceptance bar, since the uncapped-parallelism runs this phase's investigation worked through are a local convenience, not the gate (CI already runs `workers: 1`, where none of the contention above can occur).
- **The test owed since Phase 5** — a permission-gated action called directly by a session that lacks the permission, asserting the handler did not run — is written, at the unit level rather than e2e: a Server Action is reachable from a browser only through React's own POST protocol, which a test that reimplements would pass for the wrong reason the moment the wire format drifts.

**Not delivered, and why:** the Cmd+K command palette, the media where-used index, file replace, and bulk delete — all named by docs/06 and all explicitly deferred to a short Phase 6.5 by the owner's own "core first, polish after" call before the phase began. Also not delivered: `INVITED` rows in the users list before an invitation is accepted — `sendInvite` from Phase 5 issues a token with no user row by design, and pre-creating one would make every accepted invitation fail on the unique email; the list shows a separate "not yet accepted" line instead of faking a row.

**Decisions:** D-104 (TanStack Table and date-fns installed and removed, on evidence) · D-105 (`forbidden()` for a real 403) · D-106 (the e2e pool, self-healing) · D-107 (a global counter under full parallelism is not exactly assertable, and should not be forced to be).

---

## Phase 7a — Pages and the section editor · done 2026-12-02

**Agreed with the owner before planning:** docs/14's "Phase 7" splits into 7a (pages + the section editor, this work) and 7b (menus, blog, taxonomy) once 7a's shared pieces exist to build on. Rich text matches `RichText.tsx`'s whitelist exactly; the SEO tab is fields, not the full docs/08 audit panel. Built in three stages: a foundation (mine), the section editor and publish/revisions/SEO/preview in parallel (two agents), then integration (mine).

**What exists now**

| | |
|---|---|
| `src/server/repositories/pages.ts` / `services/pages.ts`: `listPages`, `getPageDetail` (draft sections through `parseSections`, same shape `database.ts` builds — D-090), `listServicePages`, `slugAvailable`, `searchPages`, `listRevisions`; `createPage`, `duplicatePage` (never auto-publishes the copy), `updatePageSettings` (slug change on a **published** page writes a `Redirect` row — D-095's write half), `deletePage`, `publishPage`/`unpublishPage`/`restoreRevision`, `updatePageSeo`, `reorderServices` | this phase's version of `audit.ts` |
| `src/lib/protected-pages.ts`: the home page and the two form pages (`contact-us`, `job-order-form`, `candidate-cv-form`) cannot be deleted or have their address changed | docs/06 §1 |
| `SortableList` (`dnd-kit`, keyboard-reachable), `LinkValuePicker` (all 6 `LinkValue` kinds, debounced search for page/post/file/service/category) | shared with Phase 7b's menu tree |
| `/admin/pages` (list, filters, create/duplicate/delete) and the editor shell `/admin/pages/[id]` (top bar, status pill, three tabs: Content, SEO, Settings) | `src/app/(admin)/admin/(shell)/pages/` |
| The generic, descriptor-driven `SectionEditor` — every one of the 27 section types, from its own `fields.ts` and the exact zod member `parseSections` uses, including recursive `list`/`group`, `showWhen`, and pickers for `image`/`reference`/`link`/`icon`/`youtube` | `src/components/admin/pages/SectionEditor.tsx` |
| The `RichTextField` (Tiptap), restricted to exactly `RichText.tsx`'s whitelist | `src/components/admin/pages/RichTextField.tsx` |
| The section list: add/remove/duplicate/show-hide/reorder, 3s-debounced autosave + Ctrl/Cmd+S, draft-only (`saveSectionsAction`) | `src/components/admin/pages/ContentTab.tsx`, `src/actions/page-sections.ts` |
| Publish/Unpublish, the Revisions disclosure with restore (never auto-publishes), the SEO tab (meta title/description with counters, focus keyword, canonical, robots, OG + image picker), the preview route (`/admin/pages/[id]/preview`, draft data through the real `PageTemplate`/`SectionRenderer`) | `src/components/admin/pages/PublishControls.tsx`, `RevisionsPanel.tsx`, `SeoTab.tsx`; `src/actions/page-publish.ts`; `src/app/(admin)/admin/(shell)/pages/[id]/preview/` |
| `/admin/services` — service order, icon, summary, drag to reorder; a service *is* a page (`isServicePage`), so this is a filtered, reorderable view of the same list, not a second content type | `src/app/(admin)/admin/(shell)/services/`, `src/components/admin/ServiceOrderList.tsx` |

**Two bugs this phase's own fix exposed, both pre-existing and dormant until something finally read the data they were wrong in:**

- **D-108 (`loadPageByPath` reading live rows, not the published snapshot)** was found and recorded during the foundation stage, closed during the parallel stage: the public reader now branches on `publishedRevisionId`, falling back to the live rows for a page that predates real publishing. Closing it immediately surfaced the next one —
- **The seed script's initial revisions were in the wrong shape.** `prisma/seed.ts` already wrote one `PageRevision` per seeded page "so a page has a history from the first day," but its snapshot had no section `id` at all and kept `envelope` nested rather than flattened — wrong since Phase 4, invisible because nothing had ever read a `publishedRevision.snapshot` before D-108's fix made the public site do exactly that. Every seeded page 404ed under `CONTENT_SOURCE=database` the moment the branch went live. Fixed in the seed script (reads the rows `createMany` just wrote back out by id, builds the snapshot in the one shape the readers already use) and, for data already seeded, by republishing all 19 then-published pages once through the real `publishPage`.
- **D-109: the proxy's known-paths list was fixture-only.** `src/proxy.ts` rewrote anything outside a fixed, fixture-derived set to `/_404` *before* the request ever reached the page component — a gap its own Phase-3 comment already named this phase as responsible for closing, found by the phase's own acceptance test (a page created and published entirely through the admin, still 404ing with a correct revision and a correct reader). Fixed with a memoised, database-backed check under `CONTENT_SOURCE=database` only — zero cost and no Prisma import under `fixtures`, including the static export.

**Verified:** `pnpm verify` green on both content sources. **443 unit tests** and the full e2e suite — **195 passing + 1 correctly skipped** on `fixtures`, **196 passing** on `CONTENT_SOURCE=database` — at `--workers=4`, zero failures, including the phase's own acceptance line written as a test (`tests/e2e/pages-publish.spec.ts`, database-only): an edit goes live within the documented version-bump window after Publish, a later draft edit does **not** leak to a visitor on its own (the exact scenario D-108 was for), a second publish updates what is live, and restoring a revision changes the draft without publishing it. `tests/e2e/pages.spec.ts` covers the list, the editor shell, Settings saves, the home page's address being genuinely locked, create → duplicate → delete, and the services manager.

**Not delivered, and why:** the live-preview iframe docs/04 section 5 describes inside the editor itself (a separate route exists and works; it is not embedded in the Content tab) and pruning revisions past the last 30 — both named in docs as later/cron work, not this phase's acceptance bar.

**Decisions:** D-108 (closed — the public reader now uses the published snapshot) · D-109 (the proxy's known-paths check is database-aware under `CONTENT_SOURCE=database`).

---

## Phase 7b — Menus and the blog · done 2026-12-03

**The second half of docs/14's Phase 7**, split from 7a by the owner's own call before either was planned: the menu manager and the blog (posts, categories, tags, scheduling, revisions). Nothing new installed — `dnd-kit`, Tiptap's `RichTextField`, `SortableList` and `LinkValuePicker` all already existed from Phase 7a and are reused as-is by both pieces. Built the same way as 7a: a small foundation (mine), two fully independent pieces in parallel (menus shares no files with the blog, unlike 7a's two pieces sharing one page-editor shell), then integration.

**What exists now**

| | |
|---|---|
| `src/server/repositories/posts.ts` / `services/posts.ts`: `listPosts`, `getPostDetail`, `slugAvailable`, `listPostRevisions`, `listAuthorOptions`; `createPost` (auto-slug), `updatePost` (the one save — title/slug/excerpt/cover/body/categories/tags/author/byline/status/`publishedAt`, computes reading time every save, snapshots a `PostRevision` and calls `publishContent` whenever the save leaves the post `PUBLISHED`), `deletePost`, `restorePostRevision` (see D-111) | this phase's version of `pages.ts` |
| `src/server/repositories/post-taxonomy.ts` / `services/post-taxonomy.ts`: category and tag CRUD, `findOrCreateTag` for the post editor's inline "add a tag." Delete-while-in-use is allowed, not refused, for both — unlike `deleteMedia`, nothing is left broken (the join rows cascade, `PostSummary` already only ever reads one category) | gated on `taxonomy:manage`, not `posts:edit` — an existing, previously-unwired permission key, correctly scoped onto the seed roles already |
| `/admin/posts` (list, filters, create), `/admin/posts/[id]` (one Content tab — no Settings split, a post has no draft columns separate from its live row — plus SEO, a revisions panel), `/admin/posts/categories`, `/admin/posts/tags` | `src/app/(admin)/admin/(shell)/posts/`, `src/components/admin/posts/` |
| `src/server/repositories/menus.ts` / `services/menus.ts`: `listMenus` (every row the table actually holds — six today — never a hard-coded set), `getMenuTree` (two levels), item create/update/delete, `reorderMenuItems` (siblings), `reparentMenuItem` (refuses a target that is itself a child, and refuses moving an item with its own children into a non-top-level slot — both directions of the depth-2 rule) | `/admin/menus`: a menu picker, two nested `SortableList`s (reorder by drag within a level; moving to a different parent is an inline "Parent" `<select>`, not cross-container drag — the approved plan's own call), a plain-list preview (not the real `Header`, which needs settings and CTAs this screen does not have) |
| The scheduled-post query fix: `loadPosts`/`loadPostBySlug`/`listCategories`/`loadSitemap` now treat a `SCHEDULED` post as visible once `publishedAt` has passed, via a five-minute epoch bucket computed once per request (never inside a `"use cache"` function — this broke every static page on the first attempt) | `src/content/sources/database.ts`, `src/content/index.ts` |
| `src/lib/reading-time.ts`, `src/components/admin/MediaPicker.tsx` (extracted once a post's cover made the same search-and-pick shape a third copy) | shared foundation, Stage 1 |

**Three bugs found during this phase, none of them new code introduced by it — each dormant until something finally exercised the exact path that showed it:**

- **D-110: a mutation's `router.refresh()` does not update an already-mounted client component's own `useState(prop)`-seeded data.** Found rereading Phase 7a's `RevisionsPanel.tsx` for the blog's own copy (the agent building it flagged the same thing independently, from the same read), and present again in the just-built `MenuTreeEditor.tsx` for three of its four mutation paths. The real risk was not cosmetic: restoring a revision left the open editor showing the pre-restore draft, and that editor's *next* autosave would have written the stale draft straight back over what was just restored. Fixed with a delayed full reload in place of `router.refresh()` everywhere this shape exists; both new e2e specs assert the restore directly against the still-open editor, not only against the database, so a regression here fails the way the bug actually would.
- **D-109's addendum: the proxy's database-aware path check only covered pages.** The identical 404 D-109 fixed for pages during Phase 7a reappeared the moment this phase's own acceptance test published a post through the admin — `knownPagePaths()` never queried `db.post` or `db.postCategory`. Widened into one `knownDynamicPaths()` covering all three.
- **D-111: a post's restore called itself unpublished when it demonstrably was not, and `publishedAt` was resetting on every edit of an already-published post.** Both from transplanting a page's rule onto a post without checking whether the reason for it still held — a page has a draft table separate from what the public site reads; a post does not, so "restore does not publish" was only true by accident, and a page's separate Publish button is what makes "every publish refreshes the date" sensible there, which a post's one combined save-and-publish action does not share. Both corrected; see the decision for the exact rules.

**Verified:** `pnpm verify` green on both content sources. **479 unit tests** (+33 for posts/menus/reading-time this phase) and the full e2e suite — **197 passing + 3 correctly skipped on `fixtures`**, **201 passing on `CONTENT_SOURCE=database`** — at `--workers=4`, zero regressions (the one `popups.spec.ts` failure seen mid-run is the same resource-contention-under-full-parallelism signature D-107 already named, confirmed clean standalone). `tests/e2e/posts.spec.ts` covers the full acceptance line — save-while-published creates a revision and goes live, a `SCHEDULED` post past its date is genuinely reachable, restoring a published post is immediate and the open editor reflects it without a manual navigation. `tests/e2e/menus.spec.ts` covers add/re-parent/remove against the real public header.

**Not delivered, and why:** the scheduled-post cron (bumping `ContentVersion` every five minutes so a due post appears without waiting on an unrelated save) is explicitly Phase 8's own task-list item (`cron endpoints: … scheduled-posts`); this phase only fixed the query condition a cron would otherwise be covering for. A `thumb` field for the services mega-panel's menu items exists on the public content contract but not on the `MenuItem` schema or docs/06's own field list for this editor — left alone, since it predates this phase and docs do not ask for it here.

**Decisions:** D-109 (addendum — widened to posts and categories) · D-110 (the `router.refresh()` staleness fix) · D-111 (a post's restore publishes immediately when the post is live; `publishedAt` no longer resets on every edit).

---

## Phase 8a — Forms submission pipeline, PDF & email · done 2026-12-03

**Agreed with the owner before planning:** docs/14's Phase 8 splits into 8a (this work — the write path: anti-spam, file storage, the six public Server Actions, PDF generation, email with retry, a standalone Settings → Email screen) and 8b (proposed separately once 8a is reviewed — the three lead-admin modules and the cron endpoints), since 8b's admin screens have nothing to list until 8a's pipeline is writing rows. Settings → Forms and the captcha provider stay Phase 9's (D-112); Settings → Email is its own standalone screen, not the Phase 9 settings shell (D-113). Built in three stages: a foundation (mine), the pipeline/forms and the PDF/templates/settings-screen in parallel (two agents), then integration (mine).

**What exists now**

| | |
|---|---|
| `src/server/security/anti-spam.ts`: `issueFormToken`/`verifyFormToken` — one HMAC-signed token carrying the render timestamp and a math question's answer, issued by a Server Action on mount rather than read from the page's own render (D-115) | `src/actions/form-token.ts` |
| `src/server/storage/private-files.ts`: `receiveUpload`/`uploadProblem` — re-checks size and extension, then sniffs magic bytes against a per-kind table, so a forged file that passes the browser's own extension check is still refused server-side | gated entirely behind the six Server Actions; nothing public reads a stored file yet — that is 8b's download route |
| `src/server/repositories/inquiries.ts` + `job-orders.ts` + `candidates.ts`, each paired with a `services/` file: `createInquiry`, `createJobOrder` (items, server-computed `totalQuantity`, reference-number collision retry), `createCandidateApplication` (the placeholder-ownerId-then-update pattern for `CandidateApplication.cvFileId` ↔ `PrivateFile.ownerId`'s circular reference) — each one transaction: lead (+ items) + `PrivateFile` rows + `LeadActivity("created")` | this phase's version of `pages.ts`/`posts.ts` |
| `src/actions/public-forms.ts`: the six Server Actions (`submitContact`, `submitConsultation`, `submitQuickJobDemand`, `submitJobOrder`, `submitQuickCv`, `submitCandidateCv`), each the full docs/10 §3 pipeline — honeypot → anti-spam token → rate limit (D-114.1) → file upload → the repository transaction → PDF + email after commit, so a PDF or email failure never costs the lead | `src/forms/FormShell.tsx`/`ShortForms.tsx`/`JobOrderForm.tsx` wired to it; `StubNotice` and `useStubSubmit()` gone |
| `src/server/pdf/job-order.ts`: `generateJobOrderPdf` — pdf-lib, standard fonts, manual page-break via a Y-cursor, A4 per docs/10 §5 | `src/server/mail/templates/leads.ts`: the seven typed template functions from docs/10 §4's table, on `templates/shared.ts`'s `wrap`/`escapeHtml` (Phase 5's `templates.ts` split into `templates/auth.ts` + `shared.ts`, no behaviour change) |
| `transport.ts` extended: `OutgoingMail` gained `attachments` and `replyTo` (D-116); a failed send now backs off (`QUEUED` + `nextAttemptAt`, 5 min → 15 min → 1 h → 6 h) instead of going straight to `FAILED`, giving up only on the 5th attempt (D-114.3) | `src/lib/reference-number.ts`: `jobOrderReference()` (D-114.2) |
| `/admin/settings/email` (D-113) — reads/writes `SiteSetting("smtp")`, blank password keeps the stored encrypted value, a "send a test email" action | `src/app/(admin)/admin/(shell)/settings/email/`, `src/actions/settings-email.ts`, `src/components/admin/settings/EmailSettingsForm.tsx` |
| `nav.ts`: "Leads" (Inquiries/Job Orders/Candidates, under `/admin/leads/…` per docs/06 §1's own IA) and "Settings" (Email settings) — present now even though the list screens are 8b's, the same way 7b added "Posts"/"Menus" ahead of their own build | gated on the existing `leads.*:view` / `settings:view` permission keys |

**One new dependency:** `pdf-lib` 1.17.1, exact-pinned.

**Five bugs found during integration, none of them Stage 2's fault:**

- **D-115: the time-trap's own 3-second minimum age was tripped by Playwright itself.** Both the home page's consultation form and the full job order form's e2e tests, rewritten to drive the now-real pipeline, failed with the generic spam-rejection message — not because anything was wrong with the forms, but because an automated fill-and-submit can finish inside the 3 seconds the time-trap requires to rule out a scripted instant submit. Fixed in the shared `answerCaptcha()` test helper, not in the product: it now waits out the remainder of a 3.2 s window after reading the captcha question, for every spec that drives a real submission.
- **A filled honeypot does not reach the server at all when JavaScript is on.** The shared `antiSpam.website` schema field already carries `z.string().max(0)`, so react-hook-form's client-side validation rejects a filled honeypot before `handleSubmit`'s `onValid` — and therefore the Server Action — ever runs. The matching `honeypotTripped()` check in `public-forms.ts` is real defence in depth, but only for a request that skips the browser's own validation (a direct POST, or JavaScript disabled); a JS-enabled Playwright page cannot exercise that path, so the new e2e case asserts the behaviour that is actually reachable — nothing is sent and nothing is shown — rather than a server message that would never appear.
- **`nav.ts`'s first draft used flat routes** (`/admin/inquiries`, `/admin/job-orders`, `/admin/candidates`) instead of docs/06 §1's actual `/admin/leads/<kind>` nesting, which is also what Agent B's mail-template admin links had already used independently and correctly. Caught checking the two agents' work against each other during integration; `nav.ts` corrected to match.
- **D-117, found only once the full suite ran, not just the new specs:** the new "Email settings" nav link made three existing `tests/e2e/pages.spec.ts` locators (aimed at the page editor's own Settings tab) ambiguous, since `getByRole`'s name match is a case-insensitive substring by default; and the new rate-limit-exhaustion test raced against its own mobile-webkit run, both projects hammering the same globally-shared "unknown" bucket at once. Both fixed — `exact: true` on the three locators, a synthetic `X-Forwarded-For` per rate-limit test instead of a shared reset.
- **D-118, found but out of scope:** `tests/e2e/users.spec.ts`'s account-suspension test fails reproducibly — confirmed via `git stash` against the unmodified tree — on code this phase never touched. Recorded, not investigated here.

**Verified:** `pnpm verify` green — **515 unit tests**, `pnpm build` prerenders every public route exactly as before (no route turned dynamic by anything this phase added). The full `tests/e2e/forms.spec.ts` + new `tests/e2e/forms-submission.spec.ts` — **32 passing**, chromium + mobile-webkit — covers the phase's own acceptance line: happy path per form (lead saved, the real reference number shown, the console-fallback email printed when no SMTP settings exist), spam rejection (honeypot, wrong captcha), rate-limit exhaustion (a 4th submission inside the candidate bucket's 10-minute window turned away), and a forged-file rejection (right extension, right size, wrong magic bytes — the exact gap the browser's own `fileProblem` check cannot close). The full project e2e suite was re-run twice after integration, once to find D-117's two regressions and once at `--workers=1` to confirm them fixed with a clean, contention-free signal: **392 passing**, chromium + mobile-webkit, with only D-118's pre-existing, out-of-scope failure left.

**Not delivered, and why:** CV/attachment downloads have no route yet — a permission-checked download route is explicitly 8b's (the lead-admin screens are what link to one). The email retry cron that clears a `QUEUED`/backed-off row is also 8b's, named as such in the approved plan.

**Decisions:** D-112 (captcha provider and Settings → Forms deferred to Phase 9) · D-113 (Settings → Email as its own screen) · D-114 (rate-limit bucket sharing, reference-number generation, email retry backoff) · D-115 (anti-spam token issued on mount, not at render; the e2e time-trap fix) · D-116 (Reply-To on admin notifications) · D-117 (two full-suite-only e2e regressions, both fixed) · D-118 (a pre-existing, out-of-scope `users.spec.ts` failure, found and recorded, not fixed).

## Phase 8b — Lead admin, email retry, and the cleanup/retention crons · done 2026-12-04

Everything 8a's own plan deferred to "everything that reads what 8a wrote": the three lead-admin modules, the email retry cron, and the cleanup/retention/scheduled-posts cron endpoints docs/13 §7 specifies. Built in three stages: a foundation (mine — cron auth, the private download route, the retry-capable email transport, the shared `LeadActivity` repository), two agents in parallel (Agent A: Inquiries + Job Orders; Agent B: Candidates + the entire cron subsystem), then integration (mine).

**What exists now**

| | |
|---|---|
| `/api/private/[id]/route.server.ts` — permission-checked download, `PrivateFile.ownerType` mapped to `leads.<type>:view` (D-119) | mirrors `/api/media`'s ETag/304 handling, no extension whitelist — `mime` is trusted since only server code ever writes a row |
| `transport.ts`'s `EmailLog.payload` now also carries the rendered `{text, html}` body; new exported `retryQueuedEmails()` resends a `QUEUED` row past its `nextAttemptAt` **in place** rather than creating a second log row, re-reading a job order's current PDF from disk when one is attached (D-120) | `src/server/cron/emails.ts` is a five-line wrapper over it |
| `src/server/repositories/lead-activity.ts`: `recordLeadActivity`/`listLeadActivity`, replacing three inline `tx.leadActivity.create` duplicates in 8a's own create-services | shared by all three lead-admin modules and the retention cron |
| Inquiries + Job Orders admin: list/filter/search, status change, assign, notes timeline, reply-by-email, mark-as-spam; job orders also get the items table, conditions grid, PDF download + regenerate | `src/app/(admin)/admin/(shell)/leads/{inquiries,job-orders}/`, `src/actions/{inquiries,job-orders}.ts` |
| Candidates admin: the same shape, plus a CV preview (`<iframe>` for a PDF, a plain link otherwise) and a 1-5 rating | `src/app/(admin)/admin/(shell)/leads/candidates/`, `src/actions/candidates.ts` |
| CSV export per module, `leads:export`-gated, filter-respecting, capped at 5,000 rows | `src/app/api/leads/{inquiries,job-orders,candidates}/export/route.server.ts` |
| Four cron jobs behind one dispatcher, `x-cron-secret` checked against `CRON_SECRET` (D-121 for the exact cleanup/retention thresholds) | `src/server/cron/{emails,cleanup,retention,scheduled-posts}.ts`, `src/app/api/cron/[job]/route.server.ts` |

**No new dependency, no schema migration** — `CandidateApplication.rating` was already on the schema from Phase 4.

**Caught during Stage 1, before either agent started:** the Prisma schema's own comment on `PrivateFile.ownerType` ("candidate, job_order") undersold it — 8a's own `createInquiry` already writes `ownerType: "inquiry"` for the quick-job-demand attachment. The private download route's permission map covers all three kinds; the schema comment is still wrong and worth fixing whenever that model is next touched.

**Caught during integration:** both agents' detail-panel components hit the same latent bug independently — `Field.tsx`'s `Textarea` has no forwarded `ref`, so clearing one after a successful note/reply by `ref.current.reset()` on the `<textarea>` itself fails `tsc`. Each fixed it in their own files before finishing, by two different (both correct) routes: `CandidateDetailPanel` puts the `ref` on the enclosing `<form>` and calls `.reset()` there; `InquiryDetailPanel`/`JobOrderDetailPanel` bump a `key` on the form on a successful submit so the uncontrolled field remounts empty. Left as-is — both work, and unifying them is cosmetic, not a bug.

**Verified:** `pnpm verify` green — **559 unit tests**, `pnpm build` prerenders every existing public route exactly as before; the new `/admin/leads/*`, `/api/leads/*/export` and `/api/cron/[job]` routes all come up dynamic (`ƒ`), excluded from the static export via their `route.server.ts` naming. Manually re-read every file both agents touched for house-style and permission consistency (the export routes, the cron jobs against D-121's exact rules, `regenerateJobOrderPdf`'s old-file cleanup, the three detail panels).

**Not run:** the four new e2e specs (`leads-inquiries`, `leads-job-orders`, `leads-candidates`, `cron`) — the local MySQL instance (Laragon) was not running during integration and attempting to start `mysqld.exe` directly outside Laragon's own launcher failed on a missing plugin DLL dependency, so this needs a `pnpm test:e2e` run once Laragon is up, by whoever picks this up for review.

**Decisions:** D-119 (private download route's ownerType→permission map, three kinds not two) · D-120 (EmailLog retry architecture — the rendered body now lives in `payload`, not a template registry) · D-121 (the cleanup/retention/scheduled-posts cron's exact thresholds).

---

## Phase 9a — Site settings module · done 2026-12-04

**Agreed before planning:** docs/14's Phase 9 ("Site settings & SEO module") splits the same way 7 and 8 did — 9a is this work, ten settings groups each becoming a real, admin-editable screen actually wired into what the public site and admin already read (or, in two cases, bypassed entirely); 9b (redirects, the 404 monitor, sitemap/robots richness, `/api/og`) is proposed separately once 9a is reviewed. Built in three stages: a foundation (mine — the nested per-group schema convention, the generic settings repo, all ten nav links, the static CSP allow-list, the maintenance-gate design), two agents in parallel (Agent A: general/branding/header-footer/maintenance/popups; Agent B: contact/social/forms/integrations/security), then integration (mine).

**What exists now**

| | |
|---|---|
| `src/server/settings/repo.ts`: `readSettingsGroup`/`writeSettingsGroup`, the two generic halves of the read-with-fallback/upsert shape `smtp`/`security` already hand-rolled | every group's own `src/server/settings/<group>.ts` owns its secrets, validation and cache-bump decision on top of these two |
| Ten settings screens, each gated on `settings:view` to open and its own finer permission to save (`settings:manage` for most, `settings.email/integrations/security:manage`, `system:maintenance` for maintenance alone) | `src/app/(admin)/admin/(shell)/settings/{general,branding,header-footer,popups,maintenance,contact,social,forms,integrations,security}/`, matching `src/actions/settings-*.ts` and `src/components/admin/settings/*SettingsForm.tsx` |
| `settingsSchema` (`src/content/contract.ts`) extended with six nested public groups (D-122): `branding`, `headerCtas`, `footer`, `popups`, `maintenance`, and the public half of `integrations` | `src/content/sources/database.ts`'s `loadSettings()` reads all six, `publicIntegrationsOf()` picking only the public fields out of the `integrations` row (R8) |
| The public frontend actually wired to these settings: `Header.tsx`'s utility strip, `Footer.tsx`'s social links/CTA band/company-profile link, `Logo.tsx`'s optional uploaded image (SVG mark stays the default until one is configured), `PopupHost.tsx`'s copy, a new `Analytics.tsx` (conditional GA4/GTM/Meta Pixel `<Script>` tags) | `src/app/(site)/site-layout.tsx`, `src/components/site/{Header,Footer,Logo,PopupHost,Analytics}.tsx` |
| The maintenance gate (D-124): `site-layout.tsx` renders a new `<MaintenancePage>` instead of the real chrome when `maintenance.enabled` and the visitor is not a signed-in admin | `src/components/site/MaintenancePage.tsx` |
| Dynamic, branding-driven `manifest.ts`/`icon.tsx`/`apple-icon.tsx` (D-126), added to `scripts/build-static.mjs`'s existing move-aside/restore list alongside `robots.ts`/`sitemap.ts` | `src/app/{manifest.ts,icon.tsx,apple-icon.tsx}`, `tsconfig.static.json` (new) |
| The static CSP allow-list for every analytics/verification/Turnstile host (D-123) | `src/proxy.ts`'s `publicCsp()` |
| A real Turnstile branch in anti-spam, wired into all six public form actions (D-128) | `src/server/security/anti-spam.ts`, `src/actions/public-forms.ts` |
| `cron/retention.ts`'s `CV_RETENTION_MONTHS` constant replaced by a real `forms.cvRetentionMonths` settings read, closing out D-121's own note that this was shaped for exactly this | `src/server/cron/retention.ts` |

**No new dependency, no schema migration** — `SiteSetting`/`ContentVersion` already existed.

**Two pre-existing bugs this phase's own "make every setting real" scope closed (D-127):** `Header.tsx`'s utility strip was reading hardcoded literals instead of `settings.licenceNumber`/`.associations`/`.contact`, which already existed and were already correct; `site-layout.tsx` imported `headerCtaLinks` straight from a fixture file *even in the database build*, so a header CTA could never be admin-edited no matter what got saved. Both fixed; both behaviour-preserving the moment this phase ships, since the new schemas' defaults are today's exact literal/fixture values.

**One real bug found integrating against a freshly seeded database, not a fixture (D-125):** `popupsSchema`'s `jobOrder`/`cv` sub-objects had their own fields `.default()`-ed but not the objects themselves, so a `SiteSetting("popups")` row that does not exist yet (the seed script correctly does not create one) made the public home page throw a `ZodError` instead of falling back to the default copy — zod4 only substitutes a schema's own `.default()` for a missing key, never for a present-but-empty `{}`. Fixed by giving both sub-objects their own full-object default, the same typing zod4 already required of `headerCtas`/`footer`/`maintenance`.

**Two pre-existing, out-of-scope e2e failures found, neither caused by this phase (D-129, D-130):** `pnpm build:static` fails with Next's own "Server Actions are not supported with static export," reproduced identically on the pre-Phase-9a tree via `git stash` + `git checkout 7a55f90 -- .`. The three lead-admin specs (`leads-inquiries`/`leads-job-orders`/`leads-candidates`) — never actually run since Phase 8b, per that phase's own note that Laragon's MySQL was not up during its integration — fail the first time anyone runs them, with the same "the session a test just created is not the one it ends up with" signature `users.spec.ts`'s already-recorded D-118 failure has; confirmed pre-existing the same way. Both recorded, neither investigated — out of this phase's settings-module scope.

**Verified:** `pnpm verify` green, **559 unit tests**, `pnpm build` and `CONTENT_SOURCE=database pnpm build` both clean (every existing public route renders exactly as before; the ten new settings screens come up dynamic (`ƒ`), the three new metadata routes dynamic under the database source and static under fixtures). `tests/e2e/settings.spec.ts` (new, database-only beyond its first test — a Viewer can open a settings screen but not save it; saving general settings reflects on the public home page within the documented cache-bump window; the maintenance gate hides the site from an anonymous visitor, still shows it to the admin who just enabled it, and restores cleanly after) — all passing. The full existing e2e suite re-run under `CONTENT_SOURCE=database` at `--workers=1`: **207 passing**, with exactly D-118's/D-129's/D-130's known pre-existing failures and nothing new.

**Not delivered, and why:** Phase 9b (redirects, the 404 monitor, sitemap/robots richness, `/api/og`) is explicitly deferred, to be proposed as its own plan once this stops for review.

**Decisions:** D-122 (nested per-group settings schemas; which groups bump the cache; the integrations public/secret split) · D-123 (the CSP allow-list is static, only the script tags are settings-driven) · D-124 (the maintenance gate's placement and dynamic-boundary resolution) · D-125 (popups: text yes, options no — and the zod4 default-semantics bug this surfaced) · D-126 (manifest/icon/apple-icon dual-build handling, including the static build's own `tsconfig`) · D-127 (two pre-existing bugs this phase's scope closed: the header utility strip, the `headerCtaLinks` bypass) · D-128 (the Turnstile branch wired into the six public form actions) · D-129 (a pre-existing `pnpm build:static` failure, found, left open) · D-130 (three lead-admin e2e specs showing D-118's same pre-existing session failure, found, left open).

## Phase 9b-1 — Redirects, the 404 monitor, and robots/sitemap/verification · done 2026-12-06

**Agreed before planning:** Phase 9b (the SEO toolset) was itself too big for one reviewable unit, spanning infrastructure (redirects, 404 logging, robots/sitemap/verification/IndexNow/llms.txt) and per-content UX (the per-page SEO tab overhaul, a new `/admin/seo` overview, a Defaults screen, `/api/og`). Split the same way 7, 8 and 9 itself already were — **9b-1 is this work**, the infrastructure half, closing the long-open D-095; **9b-2**, the per-content half, is proposed separately once this stops for review. Built in three stages: a foundation (mine — the proxy's redirect-lookup/hit-count/404-log extension, the `crawl` settings group, `parseCsv`, the new SEO nav section), two agents in parallel (Agent A: redirects manager + 404 monitor; Agent B: robots/sitemap/verification settings + IndexNow + the global noindex switch), then integration (mine).

**Both Stage-2 agents hit the session's weekly rate limit mid-task and stopped without reporting.** Each had already written most of its own scope (confirmed by reading every file either had touched) before the interruption. Rather than re-run either agent from scratch, Stage 3 integration (mine) picked up from their actual, uncommitted working-tree state: read every file both had produced, finished what was genuinely incomplete (the redirects manager's and 404 monitor's own admin pages had server modules, actions and components but no `page.server.tsx` wiring them together; the three public `generateMetadata` functions' verification-meta/discourage-indexing wiring was only done for the catch-all page, not `blog/[slug]`/`blog/category/[slug]`; the IndexNow key's `/<key>.txt` verification route did not exist at all), fixed what `pnpm typecheck`/`pnpm lint`/both production builds caught, and verified the whole phase exactly as if one pass had written it.

**What exists now**

| | |
|---|---|
| The redirect lookup, hit-counting and 404-logging extension to `proxy.ts` (D-131, D-132) — a second memoised map beside `knownDynamicPaths()`, consulted before the existing 404 rewrite; a match 301/302/307/308s for real or answers a plain `410`; a miss fires a fire-and-forget `NotFoundLog` upsert | `src/proxy.ts` |
| The redirects manager: list/create/update/delete, the three docs/08 B4 validations (live-path collision, outright loop rejection, chain warning + one-click collapse), CSV import/export reusing `parseCsv`/`toCsv` | `src/server/repositories/redirects.ts`, `src/server/seo/redirects.ts`, `src/actions/redirects.ts`, `src/app/(admin)/admin/(shell)/seo/redirects/page.server.tsx`, `src/components/admin/seo/{NewRedirectForm,RedirectRowActions,ImportRedirectsForm}.tsx`, `src/app/api/seo/redirects/export/route.server.ts` |
| The 404 monitor: every 404 `proxy.ts` sees, a hardcoded bot-noise pattern filter applied at the read layer (every hit still counted), "create a redirect from this" and "resolve" | `src/server/repositories/not-found.ts`, `src/server/seo/not-found.ts`, `src/actions/not-found.ts`, `src/app/(admin)/admin/(shell)/seo/not-found/page.server.tsx`, `src/components/admin/seo/NotFoundRowActions.tsx` |
| The new `crawl` settings group (D-133): robots extra rules (validated into real directives on the write side), the discourage-indexing switch, llms.txt toggle + intro text; its screen includes a sitemap preview + exclude-toggle list for pages, reusing the existing `Page.includeInSitemap` column through a new one-column action rather than widening `pages:edit`'s surface (D-136) | `src/server/settings/crawl.ts`, `src/actions/settings-crawl.ts`, `src/app/(admin)/admin/(shell)/seo/robots-sitemap/page.server.tsx`, `src/components/admin/seo/{CrawlSettingsForm,SitemapPagesList}.tsx` |
| `integrationsPublicSchema` extended with `bingVerification`/`indexNowKey`, both public and unencrypted (D-134), wired into the existing Integrations settings screen | `src/actions/settings-integrations.ts`, `src/components/admin/settings/IntegrationsSettingsForm.tsx` |
| `robots.ts` rewritten to read `crawl.robotsExtraRules`/`discourageIndexing` instead of hardcoded rules + an env-only staging check (both now OR'd); `sitemap.ts` adds image entries for blog cover images (A5) | `src/app/robots.ts`, `src/app/sitemap.ts` |
| `llms.txt`, toggle-gated, built from general settings + published service pages; the IndexNow key's own verification file at `/api/seo/indexnow-key` rather than the protocol's `/<key>.txt` root convention, which would collide with the catch-all's own dynamic segment (D-135) — both excluded from the static build via `route.server.ts` | `src/app/llms.txt/route.server.ts`, `src/app/api/seo/indexnow-key/route.server.ts` |
| Google/Bing verification `<meta>` tags and the `discourageIndexing` OR-condition, in all three public `generateMetadata` functions | `src/lib/seo-verification.ts`, `src/app/(site)/[[...slug]]/page.tsx`, `blog/[slug]/page.tsx`, `blog/category/[slug]/page.tsx` |
| IndexNow pings on publish/unpublish, fire-and-forget, console-logged on failure, skipped entirely when unconfigured | `src/server/seo/indexnow.ts`, called from `publishPage`/`unpublishPage` (`pages.ts`) and `updatePost`'s publish-transition branch (`posts.ts`, D-111's own hook) |

**No new dependency, no schema migration, no new permission** — `Redirect`/`NotFoundLog`/`Page.includeInSitemap` and `seo:manage`/`redirects:manage` all already existed, unused, from earlier phases.

**Gaps found and closed during integration, not present in either agent's own report (since neither finished reporting):** the IndexNow key's verification route did not exist at all — the Integrations screen's help text promised a `/<key>.txt` file nothing served; built `/api/seo/indexnow-key` and switched the ping to pass `keyLocation` instead (D-135). `blog/[slug]` and `blog/category/[slug]` had no verification-meta or discourage-indexing wiring at all, not even before this phase — only the catch-all page did; added both, matching the catch-all's own `verificationOf()` helper. `/llms.txt` and the new `/api/seo/indexnow-key` route were both named `route.ts`, which `output: "export"` refuses outright (a dynamic Route Handler needs `export const dynamic`, which `cacheComponents` forbids elsewhere) — renamed both to `route.server.ts`, D-084's own exclusion convention. The redirects/404 admin pages' server modules, actions and components all existed but had no `page.server.tsx` wiring them into actual screens — written during integration, matching the house `DataTable`/`PageHeader` shape every other admin list screen uses. `proxy.ts`'s `PASSTHROUGH` list (and the redirects service's matching `RESERVED_PATHS`) did not include `/llms.txt`, meaning an admin-created redirect could have shadowed it — added, defense in depth alongside the existing sitemap/robots/manifest/favicon entries.

**Verified:** `pnpm typecheck`, `pnpm lint` and `pnpm test` (**581 unit tests**, 22 new — `redirects-service.test.ts` covering the collision/loop/chain/CSV-round-trip logic with `db` mocked, `not-found-bot-filter.test.ts` covering the bot-noise pattern list) all green. `pnpm build`, `CONTENT_SOURCE=database pnpm build`, and `pnpm build:static` all run clean up through the same pre-existing D-129 wall ("Server Actions are not supported with static export," reproduced identically before this phase touched anything) — the new routes (`/admin/seo/{redirects,not-found,robots-sitemap}`, `/api/seo/indexnow-key`, `/llms.txt`) come up dynamic under the database source and are correctly excluded from the static export, with the crash-recovery move-aside/restore path (D-084) re-confirmed working after both static-build failures. `tests/e2e/redirects.spec.ts` and `tests/e2e/not-found-monitor.spec.ts` (new) were written against the house `signIn`/`notice` conventions `settings.spec.ts` already established, covering a Viewer's outright denial from both new screens, a created redirect actually redirecting a real request, a `410` answering Gone, the live-path collision refusal, a real 404 appearing in the monitor, "create a redirect" from a monitor row, and resolving a row out of the default view — **not run against a live server this session**, because the local MySQL instance was not running (confirmed: no `mysqld` process, nothing listening on 3306), the same gap D-130 already recorded for three lead-admin specs in Phase 9a. Left for the next session with MySQL available, rather than guessed at.

**Not delivered, and why:** Phase 9b-2 (the per-content SEO tab overhaul, the `/admin/seo` overview with a site health score, a Defaults screen, `/api/og`) is explicitly deferred, to be proposed as its own plan once this stops for review.

**Decisions:** D-131 (closes D-095 — the redirect lookup reuses `knownDynamicPaths()`'s own memoised pattern) · D-132 (hit-counting/404-logging as a deliberate, narrow fire-and-forget exception to "no database call") · D-133 (`crawl` is a new settings group, kept separate from `seo`) · D-134 (verification codes and the IndexNow key are public, not secrets) · D-135 (the IndexNow key file lives at `/api/seo/indexnow-key` via `keyLocation`, not the root `/<key>.txt` convention, which would collide with the catch-all's dynamic segment) · D-136 (sitemap exclude toggles stay pages-only).

## Phase 9b-2 — Per-content SEO tab, the `/admin/seo` overview, Defaults, and `/api/og` · done 2026-12-07

The per-content half of docs/08's SEO toolset, deferred when 9b-1 stopped for review. Built in three stages: a foundation (mine — the `settingsSchema.seo` default fix, extending `SeoRow`/`PostSeoRow` with `SeoMeta`'s already-migrated `twitterCard`/`schemaType`/`schemaExtra` columns, the admin-wide discourage-indexing banner), two agents in parallel (Agent A: the per-content SEO tab, the slug-redirect confirm, posts' redirect-on-slug-change write; Agent B: the `/admin/seo` overview, the Defaults screen, `/api/og`), then integration (mine).

**Both Stage-2 agents hit the session's 5-hour rate limit mid-task and stopped.** Unlike 9b-1's agents, both were resumable — `SendMessage` to each agent's id picked up its own transcript and both finished the exact brief they were given, reporting back fully. No file was left half-written this time, but integration still found two real gaps, below.

**What exists now**

| | |
|---|---|
| The SEO tab (pages and posts both): an interactive slug-redirect confirm naming the exact redirect a save will create; a live SERP preview and a social-share preview, computed from the form's own current state; a live on-page checks panel (title/description length bands, focus-keyword-in-title/description/slug, OG-image presence); a `twitterCard` select and a free-text `schemaType` field with a suggested-values datalist | `src/components/admin/{pages,posts}/SeoTab.tsx`, `src/components/admin/{pages,posts}/SettingsTab.tsx`/`PostEditorForm.tsx`, `src/components/admin/seo/{seoChecks.ts,SeoPreview.tsx,OnPageChecks.tsx}` |
| Posts now upsert a `Redirect` on a published slug change, the same shape pages have always had (D-139) | `src/server/services/posts.ts` |
| `/admin/seo/overview`: a health score (published pages+posts with a complete meta title and description), an issues table (missing entries, duplicate titles/descriptions, orphan pages) | `src/server/seo/overview.ts`, `src/app/(admin)/admin/(shell)/seo/overview/page.server.tsx` |
| `/admin/seo/defaults`: the `seo` settings group's own screen — title template, default description, OG image, Twitter handle, founding date, `sameAs`, default locale | `src/server/settings/seo.ts`, `src/actions/settings-seo.ts`, `src/components/admin/settings/SeoDefaultsForm.tsx`, `src/app/(admin)/admin/(shell)/seo/defaults/page.server.tsx` |
| `/api/og`: a branded `ImageResponse` fallback (logo/colours from `settings.branding`), wired as the last rung of all three public `generateMetadata` functions' OG-image chain, versioned (`v=`) so a branding change busts any cached copy | `src/app/api/og/route.server.tsx`, `src/lib/og-image.ts` |
| `Organization` JSON-LD now reads the Defaults screen's `sameAs`/`foundingDate` (D-141) | `src/server/seo/schema.ts` |
| The admin-wide "discourage indexing" banner docs/08 B6 asked for and 9b-1 missed | `src/components/admin/Shell.tsx`, `src/app/(admin)/admin/(shell)/layout.server.tsx` |

**No new dependency, no schema migration, no new permission** — `next/og` ships with Next, `SeoMeta`'s three columns already existed, and `seo:manage` already covered the new screens.

**Gaps found and closed during integration:** `src/content/sources/database.ts`'s `seoOf()` has only ever read `metaTitle`/`metaDescription`/`robotsIndex` — it never resolved `ogImageId` to a URL, so a per-page/post OG image override had been dead on the public side since Phase 7a, and Stage 2's own new fallback chain would have silently always skipped its top rung (D-140). Fixed: `seoOf()` takes a resolved `ogImage` string, resolved with one extra `db.media.findUnique` per cached read. The Defaults screen's help text promised `sameAs`/`foundingDate` "feed the Organization structured data" — true now, false when Agent B wrote it, since neither agent's brief named `schema.ts` as shared ground to touch; wired in during integration (D-141). `/api/og`'s eyebrow label used `textTransform: uppercase` + tracked letter-spacing — the exact "uppercase tracked label" slop tell CLAUDE.md's design non-negotiable and the `unslop` skill both flag; removed.

**Not delivered, and why:** `schemaType` is stored and editable but has no effect on the rendered JSON-LD yet — `src/server/seo/schema.ts`'s branching logic was deliberately left unchanged (D-138), a short follow-up. `twitterHandle`/the per-page `twitterCard` have no effect on the public `<head>` either — no `generateMetadata` function sets a `twitter` metadata key, and the public `Seo` contract type has no `twitterCard` field to read one from (D-141); extending that contract is a larger change than this phase's own scope. Orphan-page detection does not see links inside `settings.headerCtas`, the footer CTA, or the two popups — a one-sided error (false "orphan," never a missed real one), accepted (D-142).

**Verified:** `pnpm typecheck`, `pnpm lint` and `pnpm test` (**581 unit tests**, unchanged in count — this phase's own correctness lives in the e2e layer and the two production builds) all green. `pnpm build`, `CONTENT_SOURCE=database pnpm build`, and `pnpm build:static` all run clean up through the same pre-existing D-129 wall; `/api/og` comes up dynamic under both real builds and is correctly excluded from the static export via `route.server.tsx`'s naming, with the crash-recovery move-aside/restore path re-confirmed. New `tests/e2e/seo-content.spec.ts` (Viewer denial from both new screens; the SEO tab's checks panel updating live with no save click; the overview rendering a health score; a Defaults round-trip save; `/api/og` answering a real `200` image with an immutable cache header) — **not run against a live server this session**, same D-130-class gap as every prior phase's integration: confirmed again this session that no `mysqld` process or listener on 3306 exists in this environment, reproduced via the identical "pool failed to retrieve a connection" failure `settings.spec.ts` and 9b-1's own new specs already hit under the same conditions.

**Decisions:** D-137 (`settingsSchema.seo`'s missing field-level defaults, fixed) · D-138 (`twitterCard`/`schemaType` wired in, `schemaExtra` deliberately left read-only) · D-139 (posts gain the `Redirect`-on-slug-change write) · D-140 (the per-page OG image override's URL resolution, missing since Phase 7a, fixed) · D-141 (`sameAs`/`foundingDate` now feed `Organization` JSON-LD; `twitterHandle`/per-page `twitterCard` do not yet reach the public `<head>`, left open) · D-142 (orphan-page detection's known blind spot: header/footer/popup links).

## Phase 10 — Hardening, performance & QA · done 2026-12-07

Ran every automatable item in `docs/16-qa-checklist.md` directly (no agents — a verification pass over existing code is not something to parallelise); logged every item that genuinely needs hardware, software, a live mail account, or a production host this session does not have, per the phase's own acceptance line ("checklist 100% complete or each exception approved and logged").

**Run and passed:**

- **Security.** `pnpm audit` found 5 advisories (1 critical, 3 high, 1 low) — all `cross-spawn`/`effect`/`minimatch`, all dev-only transitive deps of `prisma`'s own CLI tooling and `eslint`'s toolchain, never shipped (`pnpm audit --prod` was already clean). Fixed with three narrow, exact-pinned `pnpm-workspace.yaml` overrides (D-143) rather than left or chased upstream — `pnpm audit` is clean now. Grepped every file in `src/actions/` for `createAction`: all 31 reference it; the one file whose exported functions don't gate through it (`auth.ts`) already has its own comment explaining why — it *is* the pre-authentication boundary `createAction` assumes already passed. No `dangerouslySetInnerHTML` outside `JsonLd` (grepped). Admin's `X-Robots-Tag: noindex, nofollow` and private-file permission gating (`/api/private/[id]`, keyed per owner type) both confirmed in `proxy.ts`/the route itself. `/api/media` is deliberately public, by design, for public-facing images only.
- **Performance.** A real, if single-run (not the earlier phase's 3-run median — time didn't allow it this pass), Lighthouse mobile audit against the standalone build, same four templates the design phase measured: Home **68** perf (still short of ≥95, same two causes already on record — unprocessed hero photography, ~400ms of main-thread work — not fixed here, same as before), Overseas recruitment (service) **98**, Blog post **95**, Contact **83** (single-run; TBT read unusually high at 670ms, flagged for a multi-run follow-up rather than reported as a confirmed regression). Accessibility 100 on all four. SEO 69/66 on every page — `is-crawlable` failing, correct, staging is noindex until Phase 11. Best-practices 92/96 — the one real finding, below. DB query review: grepped every `for (...)` loop in `src/server/{repositories,services,seo}/*.ts` for a `db.` call inside it — none found on a public or hot path; the one genuine per-row loop (CSV import, `redirects.ts`) is an infrequent, bounded admin bulk action, already reviewed in 9b-1.
- **Accessibility.** New `tests/e2e/admin-a11y.spec.ts` — the confirmed gap (every public template already had axe coverage; zero admin screens did). One screen per admin module plus a page editor's three tabs, 28 cases across `chromium`/`mobile-webkit`.
- **Cross-browser.** `playwright.config.ts` had only `chromium` and `mobile-webkit` — no engine actually exercised Firefox's own rendering. Added a `firefox` project (binary already present locally); confirmed it lists and resolves specs correctly.
- **Content QA.** New `scripts/check-placeholder-content.mjs` (`pnpm check:content`), scanning `src/content/fixtures/**` and `prisma/seed.ts` for `TBD`/`TODO`/`XXX`/"lorem ipsum"/"to confirm"/"[insert ...]"/"placeholder" — report-only, never fails the build, since the owner's real content hasn't landed by design. Run for real: **51 markers found**, every one already named in this file's own "Outstanding from the client" list (demo logos, placeholder quotes, "figures marked to confirm," the legal pages' own placeholder notice) — confirms nothing was *silently* placeholder; everything flagged was already known and already labelled as such in the copy itself.

**Gap found, not fixed — logged (D-144):** the Lighthouse run's own console-error finding led to a real, confirmed bug: `/icon` and `/apple-icon` (both `ImageResponse`-based) 404 under `node scripts/serve-standalone.mjs` — the exact artefact Passenger serves — while `/manifest.webmanifest`/`/robots.txt`/`/sitemap.xml` (the build's other static metadata routes, none `ImageResponse`-based) all serve fine from the same running server. Confirmed pre-existing (`icon.tsx` last touched in Phase 9a) and confirmed `ImageResponse`-specific, not fixed: this is a real favicon-missing bug in what the host will actually run, worth a focused follow-up session rather than a QA-pass side quest into Next 16's own standalone-serving internals.

**Logged as open exceptions, not run — need infrastructure this session genuinely does not have:**

- NVDA/VoiceOver manual screen-reader spot checks.
- A physical-device cross-browser pass (Safari iOS, Chrome/Samsung Internet on Android) — `mobile-webkit`'s emulation is the closest available stand-in.
- Rich Results Test (Google's own tool needs a public URL, same reasoning docs/PROGRESS already gave Phase 11's own external header scan).
- Gmail/Outlook email rendering and SPF/DKIM header inspection — no production mail flow exists yet; Phase 11's own task.
- Backup/restore test, rollback test, cron-job monitoring, uptime monitoring — no production host exists yet; Phase 11's own task.
- The full e2e suite (`tests/e2e/admin-a11y.spec.ts`, `seo-content.spec.ts`, and every pre-existing spec) could not be run this session at all, not even public-only specs — confirmed this time that Playwright's own `globalSetup` unconditionally needs MySQL for test-account seeding before a single test file runs, so the gap is total, not per-spec. Same D-130-class environment gap, now confirmed at the harness level rather than per-spec.

**Addendum, same day — MySQL started, the full suite actually run.** The owner asked directly for this after the above was written. Laragon's own MySQL (already configured, just not running) started cleanly; the project's `mehman_global` database was already migrated and partially seeded from earlier work, `prisma migrate status` reported current. Running `CONTENT_SOURCE=database npx playwright test --project=chromium` for the first time ever against a live database found:

- **One real, new bug — found and fixed (D-146).** `tests/e2e/admin-a11y.spec.ts`'s dashboard case failed its first real run: `label-content-name-mismatch` (WCAG 2.5.3) on `UserMenu.tsx`'s account button. Fixed with a dedicated `sr-only` span carrying the accessible name, replacing the `aria-label` that had been disagreeing with its own now-`aria-hidden` visible-name span. All 13 admin screens plus the page editor's three tabs pass clean after the fix.
- **One test bug in this session's own new spec — fixed.** `seo-content.spec.ts`'s overview test used a loose `getByText("Health score")` that also matched the screen's own description paragraph; narrowed to `exact: true`.
- **D-118/D-130's "wrong session" bug, confirmed live for the first time (D-145), not fixed.** `leads-candidates`/`leads-inquiries`/`leads-job-orders.spec.ts` all land back on sign-in after a sign-in that reported success; `users.spec.ts`'s suspend test times out because the browser ends up authenticated as the Viewer fixture account instead of Super Admin. Both are exactly the two symptoms D-130 already predicted from indirect evidence — this is the first time either was actually reproduced. Not chased, for the reason D-118/D-130 already give.
- **Two flakes, judged not to be real bugs.** `forms-submission.spec.ts`'s candidate rate-limit test failed once, consistent with the fixed-window algorithm's own documented boundary-crossing tradeoff (confirmed via the `rate_limits` table holding zero rows for that bucket afterward, ruling out stale data). Two `styleguide.spec.ts` focus assertions failed only inside the full 4-worker run and passed cleanly every time that file ran alone — timing sensitivity under parallel load, not a regression.
- **Firefox project (added earlier this phase) confirmed for real**, not just `--list`: 26/26 passing once `npx playwright install firefox` fetched the specific browser revision Playwright wanted (a cached older revision was present, not the pinned one).
- **Final tally**: 231 passed, 4 pre-existing/environmental failures left open (D-118/D-130, the rate-limit boundary case), 0 new unexplained failures, out of the full chromium run.

**Not delivered, and why:** a true bundle-analyzer pass (`@next/bundle-analyzer`) was not added as a dev dependency — spot-checked via raw `.next/static/chunks` size instead (2.5 MB total, no new runtime dependency added by any phase this session) rather than installing a new tool for one pass; a future phase doing a dedicated performance push should add it properly rather than reuse this shortcut.

**Verified:** `pnpm typecheck`, `pnpm lint`, `pnpm test` (**581 unit tests**, unchanged — this phase added no unit-testable logic, only audit tooling and e2e specs), `pnpm build`, `CONTENT_SOURCE=database pnpm build` all green, re-run twice (before and after the dependency overrides) to confirm the override didn't regress anything Prisma's own CLI tooling does during a build.

**Decisions:** D-143 (`pnpm audit`'s five advisories, all dev-only, fixed with narrow version-pinned overrides) · D-144 (`/icon`/`/apple-icon` 404 under standalone serving — pre-existing, confirmed `ImageResponse`-specific, logged for a focused follow-up) · D-145 (D-118/D-130's session bug confirmed live for the first time, still not chased) · D-146 (`UserMenu`'s `label-content-name-mismatch`, found and fixed) · D-147 (the session bug investigated and narrowed, not fixed; the Suspense-boundary attempt kept for its own sake) · D-148 (the logo now reaches the header too, with an admin-adjustable size).

**Second addendum, same day — asked directly to find and fix D-118/D-130.** Instrumented `readSession`/`createSession`/`requireScreen`/every query `UsersPage` makes with temporary logging and ran the real failing test repeatedly against the now-running local database. Ruled out, with direct evidence, every theory D-118/D-130's own phrasing suggested: the session layer resolves the correct account on every single read, with no exceptions, including the exact runs that then hang; every individual database query the page makes completes successfully every time, with `SHOW PROCESSLIST` confirming zero stuck or blocked queries during a live hang; the React Server Component's own async function runs to completion and returns its JSX every time. One real, independent bug was found and fixed along the way: `assignableRolesFor` redundantly re-queried `listRoles()` when the page calling it had already fetched the same table — now a pure, synchronous filter over the already-fetched list (D-147). The hang itself remains open: `curl` against the failing route always returns a Partial-Prerendering shell carrying `x-nextjs-postponed: 1` rooted at `__next_error__`, but a single, isolated, real-browser visit to the exact same route resolves correctly and instantly, and three separate hand-written scripts reproducing `users.spec.ts`'s own test sequence as closely as possible — including calling the real `resetTestUsers` helper between steps — all succeeded every time. Only Playwright's own test runner reproduces it, reliably, alone, at `--workers=1`. Narrowed to a likely Next.js 16 Cache Components edge case (`instant = false`, used on every admin page per D-101, turns out — per the framework's own current documentation — to silence a dev warning, not disable Partial Prerendering, which the admin tree has no `loading.tsx`/`<Suspense>` boundary for) rather than fixed, since a blind fix nobody can reproduce outside the real test runner cannot be verified to have worked. D-147 has the full account; D-101 and every admin page's own "this page is fully dynamic" comment should be corrected the next time one of those files is touched.

**Third addendum, same day — tried the Suspense-boundary fix D-147 itself suggested.** Restructured `(admin)/(shell)/layout.server.tsx` into a plain synchronous shell with each cookie-reading piece (nav, account menu, discourage-indexing banner) behind its own `<Suspense>` boundary, matching Cache Components' own documented shape; corrected the sibling layout's comment to match. **The hang is unchanged** — the real test fails identically, at the identical line, after the identical timeout, with the fix in place. The `x-nextjs-postponed`/`__next_error__` header pair this session had been chasing turned out to be a red herring, not evidence of breakage: it is what Cache Components is documented to return for any route with a dynamic hole, and a real single browser visit — both this phase's own `admin-a11y.spec.ts` and a fresh hand-written script — has always resolved it correctly. The restructuring is kept anyway: it is architecturally correct per Next's own guidance, confirmed safe by a 29-of-30 run of `admin-a11y`/`admin-shell`/`dashboard`/`settings` specs (the one failure is pre-existing and unrelated), and the comment fixes stop a wrong assumption from being copied into a future page. The actual mechanism stays open — D-147's own update has what was and was not tried, including Next's Navigation Inspector, which would show the live resume step failing rather than inferring it from the outside.

**Fourth addendum, same day — asked to make the header/footer logo addable and resizable.** Found the upload mechanism already existed in full (logo/favicon/app-icon have been wired end to end since Phase 9a) — the real gap was narrower: `Header.tsx` never received the configured logo at all, only `Footer.tsx` did, and `Logo.tsx`'s own icon-only-header exception kept the built-in SVG mark regardless of what was uploaded (a deliberate choice, with no way for the admin to fix a badly-fitting upload). Wired `logoSrc` into the header too, and added `branding.logoScale` (50–200%, default 100) with a live, real-image preview on the Branding screen — the admin now sees the actual chosen file at the actual size, in both the header's and footer's own proportions, before saving. **Confirmed against the real database, not just typechecked**: saved through the real admin action, then measured the public home page's own rendered `<img>` elements — header at exactly 72px (48 × 150%), footer at exactly 96px (64 × 150%). New `tests/e2e/branding.spec.ts` (1 test) asserts the same thing and passes for real. Found and fixed the same `.default({})` landmine D-137 already named for the `seo` group, in a new shape: `brandingSchema.default({})` fails to typecheck once `logoScale` is required-with-its-own-default — fixed with a *complete* default object rather than removing it outright, since (unlike `seo`) the fixtures content source's own raw settings object has no `branding` key at all and depends entirely on the outer default to supply one. `MaintenancePage.tsx`'s own `<Logo>` call was left unwired — low-traffic, out of scope, flagged in D-148 rather than silently extended.

## Phase 11 — Production launch & handover · prep done 2026-12-07, cutover not attempted

Scoped from the start to what is actually finishable without the owner's own hosting access (Phase 0's D-019 deferred that setup by the owner's own choice) — stated plainly in the plan before starting, not discovered partway through.

**Delivered:**

- **`docs/ADMIN-GUIDE.md`** (new) — a non-technical, task-oriented walkthrough of every admin module as it exists today (read straight from `src/components/admin/nav.ts`, not written from memory): signing in and 2FA, the three-tab page editor and its slug-redirect notice, services, posts, menus, media, the three lead lists and their reply/assign/export actions, the SEO module (overview/defaults/redirects/404-monitor/robots-sitemap), every settings screen, users/roles, and the two concrete "before you go live" steps. Screenshots deliberately deferred — the owner's real content and branding haven't landed, and a screenshot of placeholder content would need retaking anyway.
- **`docs/OPERATIONS.md`** (new) — deliberately *not* a repeat of `docs/13-deployment-cpanel.md`'s already-thorough first-time setup, cron table and release checklist. Covers the three things that document left unwritten: a concrete rollback procedure (including when a migration needs reversing, and when it's safer to just leave an additive schema change in place), a secrets-rotation table naming exactly what each of the five env secrets protects and what rotating each one costs (built from reading the actual code each secret gates, not assumed — `SESSION_SECRET` turned out to sign the anti-spam form token, not the session cookie, which is a random database-backed token with nothing to rotate), and the literal last two steps before going live.
- **The content-QA script** (`scripts/check-placeholder-content.mjs`, built in Phase 10) is reused here as-is, pointed at whatever real content exists by the time `OPERATIONS.md`'s own go-live section is followed — no new tooling needed for this phase.
- **The "turn off discourage search engines" step** is confirmed as just the existing `crawl.discourageIndexing` switch built in 9b-1 — no new code, named as the literal last step in both new docs.
- **Deploy scripts reviewed, not changed**: `deploy/build-cpanel.sh`/`push-cpanel.sh` and `docs/13`/`docs/HOST-CHECKLIST.md` were re-read end to end against the current codebase (post-9b-1/9b-2/10) and found still accurate — no drift to fix.

**Not delivered, and why — this is the actual cutover, which needs the owner present at their own host, not a gap in this session's effort:** provisioning the real production Node app, database, SSL and `.htaccess`; DNS; SPF/DKIM/DMARC; creating real admin accounts (today's are seeded test/placeholder accounts); the 48-hour post-launch check; submitting the live sitemap to Search Console and Bing. `docs/HOST-CHECKLIST.md` (written in Phase 0) is already the exact walkthrough for that session — this phase's own status line says so rather than claiming a launch that didn't happen.

**Verified:** both new docs cross-checked against the actual current code (the nav list, the actual env var names and what each one gates, the actual deploy scripts) rather than written from general knowledge of how such docs usually read. No code changed this phase, so `pnpm verify` was not re-run for this phase specifically — Phase 10's own last green run stands.

**Decisions:** none new — this phase wrote documentation against decisions already recorded, rather than making any of its own.

### Post-launch support note, 2026-12-07

Owner reported the backend as largely non-functional: many features not working, the logo could not be added in header/footer, and the media field showed a "selection" control with no image upload or size management. See D-150.

- The dominant cause was environmental, not code: local MySQL was not running (`/api/health` returned `"db":"down"`), the same gap D-145 already named. Started it; the seeded database (129 users, 18 pages, 4 media rows, migrations current) was intact underneath. With no database reachable, every admin screen's save and read would have failed or hung, which is consistent with "many features don't work."
- `MediaPicker` — the control the logo/favicon/app-icon (Branding) and company-profile (Header & Footer) fields all use — was search-only: it could pick an existing file but had no way to store a new one, which is almost certainly what read as "a media selection option, but no upload system." It now supports an opt-in inline upload, gated on `media:upload` and wired for Branding's three fields and Header & Footer's company-profile field, reusing the same browser-side resize pipeline and size cap the full `/admin/media` library already enforces.
- The header-logo-size complaint itself (showing and resizing the uploaded logo in the header, not just the footer) was already fixed earlier the same day as D-148 — likely reported before that fix was verified, or masked by the database being unreachable during the owner's own test.
- `pnpm verify`'s four gates all pass (581 unit tests). No visual/browser QA pass was done this session (no browser automation tool available); the owner should re-test in the browser now that MySQL and the dev server are both running, and report anything that still looks or behaves wrong, with a screen name and what was expected.
- Dev server and MySQL left running (`localhost:3000`, `127.0.0.1:3306`) at the end of this session.
- **Follow-up, same day:** the owner uploaded the real logo and it still did not show. Root cause found: this machine's `.env` had `CONTENT_SOURCE=fixtures` (the pre-Phase-4 default, never flipped), so the public site was reading fixture data regardless of what the admin saved — not a logo-specific bug, but the reason *any* CMS edit would look like it "didn't take." Set to `CONTENT_SOURCE=database` and restarted the dev server; confirmed the uploaded logo now renders on the real home page. See D-150's follow-up entry. `.env` is local and git-ignored, so production's own value needs checking separately whenever that is next touched.

### Post-launch support note, 2026-12-08

Owner reported, from a screenshot, that Pages' 3-dot row menu's Duplicate/Delete did nothing anywhere in the list; asked for a direct way to add a Service; asked for a corner toast on every save and a confirm step before every delete; and asked for this to be verified hands-on — add, edit, delete, then check the public site — rather than fixed from reading code alone. See D-151.

- **Pages row menu**: found and fixed a real structural bug in `PageRowActions.tsx` — the Duplicate button closed its own ancestor `<details>` synchronously in the same click that submitted its form, a known way for a browser to drop the submission, and the one row menu in the whole admin that didn't follow the pattern every sibling menu (Users, Categories, Tags, Redirects) already used correctly. Fixed by deferring the close to the result, not the click. **Honestly caveated**: this could not be confirmed as the owner's actual root cause — `tests/e2e/pages.spec.ts` passed identically before and after the fix, and so did a hand-written realistic-click Playwright script (real `mouse.down()`/wait/`mouse.up()`, not a synthetic `.click()`). The fix is kept as real hardening regardless; if the symptom recurs, next look at the owner's own browser rather than this code path.
- **Services**: added a direct "Add service" entry point on `/admin/services` that sets `template: "SERVICE"` and `isServicePage: true` in one step and redirects into the new page's editor, replacing the previous two-step (template picker, then a separate Settings-tab checkbox) dance.
- **Feedback standardized**: `MediaDetailPanel` moved off its own local inline alert onto the shared toast (and gained a delete success toast it never had); Branding and Header & Footer settings forms now fire the same corner toast alongside their existing inline banner.
- **Dashboard**: added a real `addedThisWeek` count per figure (pages/posts/media/users), folded into each stat card's existing hint sentence ("+N this week") rather than a new chart element, plus the brand accent colour on the one lead figure — restrained depth, not a redesign, per the owner's own choice when asked.
- **Verified hands-on**, through a throwaway Super Admin account created for this session and deleted afterward (no UI deletes it; removed directly from the database): created and published a test service, confirmed it live at its own public URL; uploaded a real photo through the media library, set its alt text, confirmed the save toast, then deleted it and confirmed the delete toast; saved Branding and Header & Footer and confirmed the corner toast fires on both. `tests/e2e/pages.spec.ts` (18 cases, three browsers) and `pnpm verify` (581 unit tests, lint, typecheck, build) all pass.

**Follow-up, same day:** owner reported the favicon still wasn't showing at all. Found it was never reachable in any environment, including the already-built production bundle — `curl /icon` 404'd as the very first request against a freshly built server. See D-152.

**Follow-up to the follow-up, same day — a real mistake, said plainly:** verifying D-152 by running `tests/e2e/branding.spec.ts` deleted the owner's actual Branding settings (site name, colours, logo, favicon selection) from the live database. That spec's cleanup step deletes the whole `branding` settings row every run, and `tests/e2e` had never pointed at anything but the real, live database — same as the dev server and the admin UI. No backup existed, so nothing was recoverable; the owner has to re-enter Branding by hand. Also found, mirroring the real database to build a fix for this: 148 of 149 `users` rows were leftover e2e-test accounts from past test runs, left in the live auth system with a known test password. Deleted after confirming with the owner — one real account (`admin@mehmanglobal.com`) remains.

Fixed properly, not patched around: `tests/e2e` now runs against its own database, `mehman_global_test`, enforced two ways — `playwright.config.ts` loads `.env.test` before anything else, and `tests/e2e/helpers/db.ts` now refuses to connect to any database whose name doesn't contain "test", so this cannot happen again even if the env wiring is ever bypassed. Getting the production-equivalent build to actually pass against the new database surfaced one more real bug along the way, in Next's own build tooling rather than this codebase — see D-153 for the full chain. Running the full suite against the now-isolated, freshly-seeded database for the first time ever also surfaced seven pre-existing test failures that the real database's years of accumulated content had been quietly masking (a hardcoded address, a few seeded-row lookups with no fixture behind them) — named in D-153, not fixed here; that's its own piece of work.

- Root cause was two bugs stacked: `src/proxy.ts`'s own 404 gate never knew about Next's `icon.tsx`/`apple-icon.tsx` convention routes (added in Phase 9a, but the gate's allow-list was last touched in 9b-1 and never updated), so every request for either was rewritten to the site's 404 page before the route's own code ever ran. Fixed by adding both to the gate's passthrough list.
- Separately, once reachable, both routes fetched a media image's *bare* base path directly — correct for `next/image`'s own custom loader (which appends the real `-{width}.webp` suffix itself), but not a URL `/api/media/[...path]` will serve, so the fetch always 404'd and silently fell back to the built-in mark regardless. The same bug existed in the OG-image fallback route and three admin preview screens (Branding's logo preview, both pages'/posts' SEO social-card preview) — all fixed to resolve a real file the same way the media library's own detail panel already does (`previewOf()`).
- Fixing the OG route's URL then exposed a third, separate bug: `next/og`'s image renderer refuses to fetch loopback addresses (a real SSRF guard), which this machine's `APP_URL=http://localhost:3000` always triggers — crashing the whole response instead of erroring cleanly. Fixed by fetching the image's own bytes directly (no SSRF restriction applies to a plain server-side `fetch()`) and embedding them as a data URI instead of a URL, which is correct in every environment, not just a local workaround.
- Confirmed against the real production-equivalent build: `/icon` now returns the actual stored favicon's bytes, not the fallback. `tests/e2e/branding.spec.ts`'s own pixel-size test had been passing throughout earlier sessions without being able to catch any of this — a broken `<img>` still reserves its CSS box — so it gained a `naturalWidth > 0` check on both images, which only passes once pixels truly load. `pnpm verify` and the full `seo-content.spec.ts`/`redirects.spec.ts`/`branding.spec.ts` suites (three browsers) all pass.
- **Not fixed, flagged for later**: the same bare-path-into-a-raw-`<img>` pattern exists in five public section renderers (image-gallery, hero-slider, blog-feed, card-grid, document-gallery) — their own section-data schemas store only a bare media path, with no way to reach `next/image`'s loader today. Real uploaded photos in any of these sections render broken the same way the favicon did. Deciding the right fix (richer section schemas vs. a lighter per-render resolution) is its own piece of work, not done here.

### Deep-green sidebar, upload-only images, gallery and client-logo multi-upload (D-154)

- The admin sidebar is the deep-green band; nav text and the current-item marker are contrast-checked on it.
- Every image field is upload-only now (no library search). Gallery images and client logos can be dropped several at a time in the section editor; each file becomes a row.
- Uploaded raster images now actually render on the public site in the gallery, lightbox, logo wall and every `MediaImage` slot, and small originals no longer 404 (nearest stored width is served).
- Checks and limits are in D-154: e2e passes on chromium; a visual check at phone/tablet/desktop widths is still the owner's.


### Gallery, YouTube and Documents work (D-155 onward)

- **Stage A done (2026-12-13):** lint is warning-free, the last five bare-path image renderers fixed, YouTube videos no longer need a poster or a manual flag. Details and the config that must not be set are in D-155.
- **Stage B done (2026-12-13):** Gallery, Videos, Clients and Company documents are admin screens, and the four matching sections can read them (`source: dashboard`). D-156.
- **Stage C done (2026-12-13):** Documents. Office staff add CSV/XLSX sheets (title + date), edit and mark them in a table, admin sees the same file, delete later. New role Documents Manager. D-157. The public module was renamed in the UI to Licences & certificates.
- **Support fix (2026-12-19), D-159:** "gallery images added but not on the site". The live /gallery page had only typed-in photo sections, none reading the Gallery screen. New Image gallery / Videos / Documents sections now start on their screen, and the four Library screens say which published pages show them (or warn that none do). The live /gallery page still needs its section switched in the editor (ADMIN-GUIDE). e2e: `managed-content` made safe for three parallel browser projects; `all-sections` ignores WebKit's cancelled-prefetch messages (it failed on the previous commit too).

- **QA pass (2026-12-23), D-160 to D-162:** live lead forms were broken by stale files left by unzip-over deploys (now a folder swap with health check and rollback); home gallery fixed and albums picked with checkboxes; every section field now proven to reach the page by a round-trip test (six fields that never printed fixed, Heading box hidden where unused, all document pages viewable, gallery lightbox keyboard-operable); mobile first-screen overlap, blog jump, video card and single-logo marquee fixed; `pnpm qa:live` sweep added.

### Redesign (branch `redesign/2026-site`, D-166)

**Released to the live site (2026-12-30, build `2747021`):** Team section, Company profile button and the managing director signature fix. Live backup `~/db-backups/before-team.sql.gz` (also on the developer's machine), migration `team_members` applied, Team section added to Home after the gallery. The Company profile button appears once a PDF is chosen. **Later the same day, at the owner's request for a client review, the live site was given the same sample content as local:** seven sample people on the Team screen and the sample name "Md. Abdur Rahman" with a stock photo in the About page's managing director section (revision "Sample managing director for the client's review"; the one before it is in the history). Backup first: `~/db-backups/before-sample-team.sql.gz`. These are not real people and are to be replaced or removed after the review. Live sweep of 57 pages at 360, 768 and 1280 px found no problems; the 26 old addresses answer 200; user, page, post and lead counts unchanged. The local database has seven sample people and a sample managing director name for the preview only.

Fixed after: `routes.spec.ts` "a page never ends in two calls to action" expected Home to end in its own band, but Home ends in the consultation form and the approved design follows it with the footer's band; the test now expects that band on Home.

**Company profile button (2026-12-30, D-174), in review.** The footer's PDF link, already chosen under Settings > Header & footer, is now a "Company profile" button that opens the PDF in a new tab. Checked in Chrome that a PDF from `/media` opens in its viewer with the current headers; no header changed. New e2e `company-profile.spec.ts`; footer checked at 1280, 768 and 360 px. No migration.

**Team section (2026-12-30, D-173), in review.** New Team screen under Company (section heading, then people with photo, name and designation), a `team` section that slides through the people on Home, and a `/team` page with everyone. Migration `20261230060000_team_members` (additions only) is on the test database; the local and live databases wait for a backup. `pnpm import:content` puts the section on Home after the gallery, once. Checked: typecheck, lint, 824 unit tests, the Chromium e2e suite (two new Team tests), and the section and `/team` at 1280, 768 and 360 px with no sideways scroll, broken image or console error. UI choices: petrol band so Home keeps alternating colours, upright 4:5 photos with the yellow line the category cards use, initials when there is no photo.

**Released to the live site (2026-12-29, build `f5c2a1b`).** Backup taken and checked, 2 migrations, 60 content entries added, Home in the new design. All 26 old addresses still answer, 57 are in the sitemap; the live sweep of all 57 pages at 360, 768 and 1280 px found no problems, and `noindex` is gone. The import stopped once at Prisma's 5 second transaction limit, because every query crosses the tunnel; nothing was damaged, the script now allows 60 seconds and a second run finished it. That left three pictures twice in Media (`card-construction`, `card-welding`, `reach-gulf`).

Left for the owner: **live has no SMTP settings, so leads reach the dashboard but no e-mail is sent**; Blue Ocean shows twice in "Trusted by" (`BlueOcean LOGO 5` was there before); the blog post titled "hhh"; the "Feni Live Bakery" logo in the gallery; the sitemap to Search Console; merging the branch into `main`.

**Phase 7 (2026-12-29, D-172): final check done.** Steps and rollback: `RELEASE-REDESIGN.md`. Passed: typecheck, lint, 807 unit tests, all 289 chromium e2e tests, the cPanel bundle's own gates; every page at 1440, 768 and 375 px without sideways scroll, console errors or broken pictures; keyboard use of menu, popups, gallery and slider; reduced motion; empty tables and missing picture files; every row that was in the local database before the import is still there except Home's 12 old sections, which are in its history. Firefox and mobile WebKit: the public specs pass, except that Playwright's Firefox crashes under axe on two form pages (using those pages is fine) and sometimes aborts a fast navigation. Not tested: a real iPhone or Mac, a screen reader, the SSH tunnel to the host, real e-mail delivery.

**Phase 6 (2026-12-29, D-171): footer, SEO, 404s and the office phone, in review.** The live site still carries `noindex` on every page and the stand-in phone number on two service pages until the next deploy. Left for the owner: the "Feni Live Bakery" logo in the live gallery, and the test records `probe client` and `Probe album` in the local database.

**Phase 5 (2026-12-29, D-170): simple dashboard forms, country pages and the design's content, in review.** One form for services, categories, investors, countries and clients; pages for countries; a simple service page with the older one restorable; `pnpm import:content` fills the screens and arranges Home. Migration `simple_content` and the import were rehearsed on a copy of the local database, twice, the second run changing nothing; the local and live databases wait for the owner's backup. Home was compared with the design at 1440, 768 and 375 px; 17 pages had no console error and no sideways scroll at 1280, 768, 375 and 360. All chromium e2e groups pass. Two things learned: `site-modules` replaces the country list while it runs, so the job order tests must not run beside it; the test database keeps users from earlier runs. Not tested: Safari, Firefox.

**Phase 4 (2026-12-28, D-169): editor and forms, in review.** Long descriptions take pictures, videos and tables and are rebuilt from an allow list on save. One CV form for page and popup, shorter job demand rows with added optional answers, trades and countries from the dashboard, a message with phone and email when a form cannot load. Candidates filter by trade and country. No migration. Fixed on the way: notes and statuses in Leads now show without a reload; links, heading levels and pictures of a long description were lost on save; adding a picture or video replaced the one before it. The CV page and the job demand steps were checked at 1440, 768 and 375 px: no sideways scroll, no console errors, no axe violations. `forms-submission` must run on its own: seeding users for another run empties the rate limit counts, which is why its last case failed on some runs. For Phase 6: an unknown address ending in a file name inside a folder (`/private/x.png`) shows the "not found" page but answers 200.

**Phase 3 (2026-12-28, D-168): new dashboard modules, in review.** Hero slides, welcome popup, job categories, employer solutions, countries, client pages and the home gallery. Additive migration applied to the local and test databases only. New e2e `site-modules.spec.ts` covers add, edit, reorder, search, hide, delete, the public pages, 404s, the country choice being saved, and the popup's switch and dates. New pages checked at 1440, 768 and 375 px: no sideways scroll, no console errors, one h1, no axe violations at 1440 and 375. Not passing, none caused by this phase: `leads-candidates` detail (a saved note shows only after a reload; `src/actions/candidates.ts` never refreshes the page; to fix in Phase 4), `leads-candidates` search and `leads-inquiries` status (seen before this phase), `users` filter (the test database holds over 350 users, so the expected row is past the first page of 25), and the `forms-submission` rate limit case, which passes on some runs. Also for Phase 4: the Export CSV link is prefetched each time a leads list opens.

**Phase 2 (2026-12-28, D-167): existing pages restyled, in review.** All 27 section types, the three blog routes and both long forms are in the approved design, on the same data. No migration. Checked at 1440, 768 and 375 px on every page: no sideways scroll, no console errors, one h1 each. Three demo photographs added (see IMAGE-CREDITS).

Open: the live home needs its reorder script at release; the CV form still needs JavaScript (Phase 4).

- **Phase 1 (2026-12-28), design system and shared layout:** tokens, Archivo, header, mobile menu, footer, call-to-action bands, WhatsApp button, buttons, cards, form fields, page hero, process steps, FAQ, breadcrumbs. Section layouts and the home page order are Phase 2; `Photo required` frames inside sections are still there until then.

<!-- Copy the block above for each phase as it starts -->
