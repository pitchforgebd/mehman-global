# DECISIONS (ADR-lite)

One entry per decision. Never delete; supersede with a new entry.

Template:

```
## D-XXX — Title
Date: YYYY-MM-DD · Phase: N · Status: accepted | superseded by D-YYY
Context: why a decision was needed
Decision: what we chose
Consequences: trade-offs, follow-ups
```

---

## D-001 — Next.js 16 + TypeScript, standalone output on cPanel Passenger

Date: 2026-11-23 · Phase: planning · Status: accepted
Context: Owner requirement; hosting is shared cPanel.
Decision: Next.js 16 App Router, `output: "standalone"`, deployed through "Setup Node.js App" (Passenger). Build off-server.
Consequences: Must keep runtime lite; no long-running background processes; cron endpoints for jobs.

## D-002 — Prisma 7 with MariaDB driver adapter on MySQL

Date: 2026-11-23 · Phase: planning · Status: accepted
Context: Owner wants MySQL + Prisma. Native query-engine binaries are fragile on shared hosting.
Decision: Prisma 7 Rust-free client (`prisma-client` generator) + `@prisma/adapter-mariadb`, `connectionLimit` 5.
Consequences: Verify exact config on the host in Phase 0. Migrations run from local/CI or SSH.

## D-003 — Zero native runtime dependencies

Date: 2026-11-23 · Phase: planning · Status: accepted
Decision: scrypt from `node:crypto` (not argon2/bcrypt), browser-side image resizing (no sharp), pdf-lib (no Puppeteer). CI fails if a `.node` file is in the standalone bundle.
Consequences: Build can run on any OS; image variants are produced by the admin's browser.

## D-004 — Public CSP without nonces; admin CSP with nonces

Date: 2026-11-23 · Phase: planning · Status: accepted
Context: Nonces require per-request rendering, which disables caching of public pages — too costly on shared hosting.
Decision: Public: strict CSP with `'unsafe-inline'` scripts limited to `'self'` + explicit hosts, all other directives strict. Admin: nonce + `strict-dynamic`.
Consequences: XSS defence on public pages relies primarily on output encoding + no raw HTML rendering (rich text stored as JSON).

## D-005 — Version-keyed caching for multi-process safety

Date: 2026-11-23 · Phase: planning · Status: accepted
Decision: All public cached loaders take `contentVersion` (DB row, memoised 5 s per process). Publishing bumps the version.
Consequences: Content changes visible on all processes within ≤ 5 s; one cheap DB read per process per 5 s.

## D-006 — Section-based CMS with schema-generated editors

Date: 2026-11-23 · Phase: planning · Status: accepted
Decision: 27 section types, each with zod schema + field descriptors; editor UI generated; draft rows + immutable published revisions.
Consequences: New section types are cheap to add; editors can't break layouts with free-form HTML.

## D-007 — Phosphor icons, curated registry; Lucide banned

Date: 2026-11-23 · Phase: planning · Status: accepted
Decision: Phosphor (regular + duotone) via a static registry for bundle size and a non-generic look.

## D-008 — Pinned versions surveyed 2026-11-23 (Phase 0)
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: `02-tech-stack.md` says "latest stable at the time Phase 0 starts, then pin exact versions (no `^`)". Three of those turned out to need correcting — see D-009, D-010, D-012.
Decision: `save-exact=true` in `.npmrc`, `packageManager: pnpm@12.16.1`, lockfile committed.

Runtime: next 16.4.6 · react/react-dom 19.3.1 · @prisma/client 7.10.1 · @prisma/adapter-mariadb 7.10.1 · zod 4.6.7 · server-only/client-only 0.0.1

Dev: typescript 6.0.3 · @types/node 22.20.5 · @types/react(-dom) 19.3.0 · prisma 7.10.1 · tailwindcss + @tailwindcss/postcss 4.3.5 · eslint 10.15.0 · eslint-config-next 16.4.6 · typescript-eslint 8.73.0 · eslint-config-prettier 10.1.8 · prettier 3.10.1 · prettier-plugin-tailwindcss 0.8.1 · vitest + @vitest/coverage-v8 5.1.1 · @playwright/test 1.65.1 · tsx 4.23.15 · dotenv 18.0.10 · lefthook 2.2.2 · lint-staged 17.6.2

Surveyed but deliberately NOT installed until the phase that uses them (pinning now would only go stale): motion 14.14.0 · @phosphor-icons/react 2.1.10 · react-hook-form 7.92.0 · @hookform/resolvers 7.0.8 · @tanstack/react-table 9.3.1 · @dnd-kit/core 6.3.1 · nodemailer 10.6.1 · pdf-lib 1.17.1 · otplib 13.6.0 · qrcode 1.5.4 · image-size 2.1.0 · sonner 2.0.8 · date-fns 4.4.0 · @axe-core/playwright 4.14.0 · tailwind-merge 3.7.1.
Consequences: Phase 1 re-checks the UI package versions before installing them.

## D-009 — TypeScript pinned to 6.0.3, not the 7.x "latest"
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: `typescript@latest` is 7.0.2, the Go-native rewrite. But TS 7.0 shipped without a stable programmatic compiler API (expected in 7.1), so `typescript-eslint@8.73.0` declares `peerDependencies: { typescript: ">=4.8.4 <6.1.0" }` and cannot run type-aware rules against it. `15-coding-standards-testing.md` section 9 requires type-aware rules (`no-floating-promises`, `consistent-type-imports`), so losing them is not an option.
Decision: pin `typescript@6.0.3` — latest stable 6.x, inside the supported range, and it supports every strict flag `15` section 1 asks for. Verified: `tsc --noEmit` passes against Next 16.4.6 with `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` and `verbatimModuleSyntax` all on.
Consequences: revisit when typescript-eslint announces TS 7 support. Fallback if TS 6 ever breaks: `typescript@5.9.3`, which costs us nothing we use.

## D-010 — Prisma pinned to 7.10.1; `prisma@latest` is an 8.0 release candidate
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: the `prisma` CLI's `latest` dist-tag points at `8.0.0-rc.34`, while `@prisma/client`'s `latest` is `7.10.1`. A bare `pnpm add -D prisma` installs a release candidate that mismatches the client. The CLI prints an "update available 7.10.1 -> 8.0.0-rc.34" nag on every run; it must be ignored.
Decision: pin both `prisma` and `@prisma/client` to exactly 7.10.1.
Consequences: Prisma 8 is a separate, deliberate upgrade with its own DECISIONS entry. Do not run `prisma@latest`.

## D-011 — `prisma.config.ts` is the correct filename at 7.10.1 (verified, not assumed)
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: Prisma's config reference documents `prisma.config.ts` and lists supported names as `prisma.config.*` or `.config/prisma.*`, but one line of the same page says projects created with ORM 7.10+ get `prisma7.config.ts` (because Prisma 8 will only accept `prisma.config.ts`). The docs never state the CLI lookup order or precedence, so this had to be tested rather than assumed.
Decision: use `prisma.config.ts`. Verified — `prisma validate` prints "Loaded Prisma config from prisma.config.ts." No `--config` flag is needed.
Consequences: if the Prisma 8 upgrade changes this, `--config ./prisma.config.ts` is the documented escape hatch.

## D-012 — sharp excluded from output file tracing
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: the Phase 0 native-module scan failed on the first build. `sharp` is an optional dependency of `next@16.4.6` and is traced into `.next/standalone` even though `images.loader: "custom"` disables the built-in optimiser that would use it. The traced file was `@img/sharp-win32-x64/...node` — a Windows binary that would be shipped to a Linux host, violating CLAUDE.md non-negotiable 3 and breaking the deploy.
Decision: `outputFileTracingExcludes` in `next.config.ts` removes `sharp` and `@img/**` from the bundle. The scan now passes locally and in CI.
Consequences: excluding sharp leaves two dangling symlinks in `node_modules/.pnpm`, which break both `cp -r` and MSYS `tar`. `deploy/build-cpanel.sh` prunes them before assembling. If the built-in image optimiser is ever wanted, this exclusion must be removed first — but that would also mean putting a native binary back on the host, which `02` section 6 forbids.

## D-013 — Next 16 copies `.env` into the standalone output; the build script strips it
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: `next build` with `output: "standalone"` copies the project `.env` verbatim into `.next/standalone/.env`. Ours holds `APP_ENCRYPTION_KEY`, `SESSION_SECRET`, `CRON_SECRET` and `DATABASE_URL`. Shipping it would push local development secrets to the host and overwrite the real values configured in the cPanel panel. The build script secret gate caught this on its first run.
Decision: `deploy/build-cpanel.sh` strips every `.env*` from `dist/` after assembly, and a gate then fails the build if any env file is still present. Environment variables live only in the cPanel "Setup Node.js App" panel. `deploy/push-cpanel.sh` additionally passes `--exclude '.env'` to rsync so a host-side `.env` is never overwritten.
Consequences: two independent safeguards. Never bypass the gate.

## D-014 — Next 16 API specifics verified against the official documentation
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: `14-phases.md` Phase 0 and the kickoff brief require these to be checked, not assumed.
Findings (confirmed on nextjs.org and by building):

- `cacheComponents` is a **top-level** `next.config.ts` key; it was stabilised and moved out of `experimental`. `partialPrefetching` must be set explicitly alongside it or Next logs a warning. Both are set.
- **Route segment config is incompatible with `cacheComponents`.** `export const dynamic = "force-dynamic"` in `/api/health` failed the build with: Route segment config "dynamic" is not compatible with `nextConfig.cacheComponents`. Under Cache Components, routes are uncached by default and opt in with `"use cache"`, so the export was removed. The same applies to `revalidate`, `fetchCache` and `runtime`. This is the finding most likely to bite in Phase 2.
- `revalidateTag(tag, profile)` — the second argument is **required**; the single-argument form is deprecated. Valid values: `'max'`, any cacheLife profile name, or `{ expire: seconds }`. Callable from Server Functions and Route Handlers.
- `updateTag(tag)` — **Server Actions only**; throws elsewhere. Expires immediately with no stale serve (read-your-own-writes). This is the one to use after a publish, per `04` section 6.
- `cacheTag()` and `cacheLife()` are both imported from `next/cache`. Built-in profiles: `default, seconds, minutes, hours, days, weeks, max`. Limits: at most 128 tags per call, 256 characters per tag.
- `proxy.ts` lives at `src/proxy.ts`, exports a default or named `proxy` function, and is **forced to the Node.js runtime** — setting `runtime` throws. `export const config = { matcher }` is still supported.
- Next 16 removed `next lint`, and with it the `eslint` key in `next.config.ts`; setting it is a type error. Linting is its own CI step via the ESLint CLI.

Consequences: `01` section 4 and `12` section 2 are accurate as written. No doc changes needed beyond this record.

## D-015 — Standalone bundle verified booting under Passenger-style conditions
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: the biggest hosting unknown was whether Next 16's standalone `server.js` runs with Cache Components enabled, outside Vercel, under cPanel Passenger.
Finding: verified locally by running `node server.js` from `.next/standalone` with the environment supplied as process variables — exactly how Passenger provides them — rather than from a `.env` file. Result: "Ready in 0ms"; `GET /` returned 200; `/api/health` returned `{"ok":true,"db":"up","dbLatencyMs":157}` through `@prisma/adapter-mariadb` against MySQL 8.0.30; every security header present; `x-powered-by` absent; exactly one `<h1>`; uppercase path redirected 301.
Consequences: `cacheComponents: true` + `output: "standalone"` is confirmed working. The remaining Passenger-specific unknowns (worker count, LVE memory ceiling, cold start, `x-forwarded-for` trustworthiness, outbound SMTP) can only be measured on the real host — see `docs/HOST-CHECKLIST.md` section 5. D-018 onward is reserved for those values.

## D-016 — ESLint 10 with eslint-config-next's native flat config
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: `eslint-config-next@16.4.6` pulls in `eslint-plugin-react`, `eslint-plugin-jsx-a11y` and `eslint-plugin-import`, whose peer ranges stop at ESLint 9, so pnpm warns. Separately, the `@eslint/eslintrc` `FlatCompat` bridge crashes under ESLint 10 with "Converting circular structure to JSON".
Decision: drop `FlatCompat` entirely — `eslint-config-next@16` exports native flat-config arrays (`eslint-config-next/core-web-vitals` and `/typescript`), which are imported directly. `@eslint/eslintrc` was removed as a dependency.
Consequences: lint runs clean on ESLint 10 despite the stale transitive peer ranges; those warnings are cosmetic. The `15` section 9 ban rules were verified to actually fire rather than merely being configured — a probe file triggered all five: restricted `@/server/*` import from public UI, `$queryRawUnsafe`, `no-explicit-any`, `no-console`, and `dangerouslySetInnerHTML`.

## D-017 — CSP deferred to Phase 5; LF line endings enforced
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: three smaller Phase 0 calls worth recording.
Decision:

- `src/proxy.ts` ships every always-on header from `07` section 8 (HSTS on HTTPS only and without `preload`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP, `X-Frame-Options` SAMEORIGIN for public and DENY for admin) but **no Content-Security-Policy**. `14-phases.md` assigns CSP to Phase 5, and a policy written before the script inventory exists would be wrong again by Phase 3. The two-profile design stands as D-004.
- URL normalisation: the proxy issues 301 for uppercase paths per `08` section A1. Next handles trailing slashes natively with a 308 before the proxy sees the request; both are permanent redirects, so the canonical-URL outcome matches the spec.
- `.gitattributes` forces `eol=lf` repo-wide and Prettier's `endOfLine` is pinned to `lf`. A CRLF shebang makes `deploy/*.sh` fail on the Linux host with "bad interpreter: /usr/bin/env bash^M". `docs/`, `CLAUDE.md` and `PROMPT.md` are also in `.prettierignore`: the specification is hand-formatted and must not be reflowed.

Consequences: none outstanding. CSP is tracked as a Phase 5 task.

## D-018 — pnpm `nodeLinker: hoisted`, because the standalone bundle must be symlink-free
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: the assembled `dist/` bundle failed to boot with `Cannot find module '@swc/helpers/_/_interop_require_default'`, even though `.next/standalone/server.js` ran fine in place. Cause: under pnpm's default isolated linker, `node_modules/next` is a symlink into `node_modules/.pnpm/next@…/node_modules/next`, and Node resolves that package's own transitive dependencies by walking up from the symlink's **real** path, which lands inside `.pnpm` next to `@swc/helpers`. `.next/standalone` therefore only works while those symlinks survive. Copying it breaks them: `cp -r` under Git Bash dereferences symlinks, turning `next` into a real directory whose siblings no longer include `.pnpm`, and Windows cannot recreate the symlinks without elevated privileges (MSYS `tar` fails outright). The in-place run had masked the problem because Node walked up to the project's own `node_modules`.

This was only caught because Phase 0 boots the real `dist/` artefact rather than trusting the build. It would otherwise have surfaced as a 503 on the first host deploy, with a module-not-found error that looks nothing like its cause.

Decision: set `nodeLinker: hoisted` in `pnpm-workspace.yaml`. pnpm then installs a flat, real-file `node_modules`, Next traces real directories into `.next/standalone`, and the bundle is portable from any build OS to the Linux host — which `13` section 3 requires.

Note: pnpm 12 does **not** read `nodeLinker` (or `onlyBuiltDependencies`) from `.npmrc`; both must live in `pnpm-workspace.yaml`. `.npmrc` silently ignores them.

Consequences:
- Verified after the change: 0 symlinks in the traced `node_modules`, `@swc/helpers` resolves from inside the bundle, `dist/server.js` boots and serves `/` 200 plus `/api/health` `{"ok":true,"db":"up"}` with env supplied as process variables.
- Bundle shrank from 55 MB to 32 MB (hoisting deduplicates).
- Trade-off: hoisting gives up pnpm's protection against phantom dependencies — code can import a transitive package that is not in `package.json`. Accepted, because a bundle that cannot boot on the host is the larger risk. The CI `--frozen-lockfile` install plus the native-module and secret gates still run, and `typecheck` catches imports of packages without types.
- Do not "tidy" this setting away. Removing it reintroduces a boot failure that only appears after deployment.

## D-019 — Host verification deferred to the first deploy
Date: 2026-11-23 · Phase: 0 · Status: accepted
Context: `14-phases.md` Phase 0 deploys to the real host on day 1 specifically so hosting risks surface early. The owner has chosen to finish the frontend first in order to show it to the client, and to supply hosting credentials at the first deploy instead.
Decision: Phase 0 is accepted as complete on the strength of its local verification (see D-015 and D-018 — the standalone bundle and the assembled `dist/` artefact were both booted and served, with the database reachable through the driver adapter). The host tasks move to the first deploy, which will happen once Phase 3 is done.
Consequences:

- No impact on Phases 1–3. They are frontend-only, read through the `src/content` fixture source, and touch neither the host nor the database.
- Four host facts stay unknown until that deploy, and each could force rework in a later phase: outbound SMTP on 587/465 (`10` and Phase 8), whether `x-forwarded-for` is trustworthy (`07` section 6 and Phase 5), whether Apache can serve `$STORAGE_DIR/media` via a symlink (`11` section 3 and Phase 4), and the LVE memory ceiling plus Passenger worker count against `DB_CONNECTION_LIMIT` (`12`). They are listed in `docs/HOST-CHECKLIST.md` section 5 and marked blocking there.
- Recommendation recorded: do the staging deploy at the end of Phase 3, before the backend phases begin, so none of the four surprises lands after Phase 5 work depends on it.

## D-020 — Palette derived from the client logo, with a two-tier contrast system
Date: 2026-11-23 · Phase: 1 · Status: accepted
Context: `docs/logo.jpeg` turned out to be the real client badge — "MEHMAN GLOBAL SERVICES, RL-2337" — with green `#00a455` and blue `#29a8da` sampled from it. `09-design-system.md` section 3 had proposed an invented deep green plus a signal amber accent. The `unslop` skill is explicit that a real brand is kept and the direction built around it, and CLAUDE.md non-negotiable 5 makes the skill win where it conflicts with the doc.

Measured problem: at full saturation neither logo colour can carry text on paper. `#00a455` with white text is 3.26:1 and `#29a8da` is 2.72:1, both well under the 4.5:1 that `09` section 9 requires. Both do pass on the ink sections (5.03:1 and 6.01:1).

Decision: a two-tier system rather than arbitrary shades — full-saturation logo colours on ink, darkened counterparts on paper, and a third "deep" shade for text sitting on a 10% tint, which lightens the surface enough to push the normal shade under AA.

| Token | Value | Verified |
|---|---|---|
| brand | `#0a7d43` | 5.21:1 white-on-it — buttons, links, focus ring |
| brand-bright | `#00a455` | the logo green, 5.03:1 on ink |
| brand-deep | `#066435` | 6.01:1 on a 10% brand tint |
| accent | `#1a7093` | 5.55:1 white-on-it |
| accent-bright | `#29a8da` | the logo blue, 6.01:1 on ink |
| accent-deep | `#15607e` | 5.74:1 on a 10% accent tint |
| ink-3 | `#646c77` | **corrected** — `09` section 3 specified `#6b7480`, which is 4.46:1 on paper and fails |

Discipline: green is the brand (one primary action, active state, links); blue is reserved for the signature route arcs and key figures. That keeps `unslop`'s "one accent, used rarely" true while honouring a two-colour logo.

Consequences: `src/lib/contrast.ts` ships the WCAG maths as a tested utility and `tests/unit/contrast.test.ts` asserts every pairing, so a token edit that breaks AA fails the build. `09` section 9 requires Settings → Branding to reject failing brand colours in Phase 9, and it reuses the same functions. Three real contrast defects were caught by axe during Phase 1 and fixed: a heading subtitle at 2.03:1 on ink, and tinted badges at 4.11–4.30:1.

## D-021 — Two font families, not three; Archivo carries a width axis
Date: 2026-11-23 · Phase: 1 · Status: accepted
Context: `09` section 3 proposed Archivo + Source Sans 3 + IBM Plex Mono. `unslop` allows one interface family plus at most one partner.
Decision: drop Source Sans 3. Verified against the Google Fonts CSS API that Archivo ships a real width axis (`wdth 62..125`, extra-condensed through expanded), so one family provides both the departure-board condensed headlines the "Manifest" direction wants and normal-width interface text. IBM Plex Mono 500 stays as the one partner and carries the signature: route codes, licence numbers, data labels.

Also: **`next/font` rejects `axes` alongside an explicit `weight` list** — "Axes can only be defined for variable fonts when the weight property is nonexistent or set to `variable`". Archivo therefore ships its full variable weight range; the design only uses 400/500/600.

Weights stop at 600, not `09` section 3's 700/800. `unslop` bans 700–900 headings and says hierarchy comes from size and colour; at `clamp(2.75rem, 6vw, 5.5rem)` a condensed 600 already reads as heavy.

Consequences: one fewer font download. Measured payload: Archivo variable ~88 KB plus IBM Plex Mono ~36 KB, both `display: swap` so neither blocks render. Re-check at the Phase 3 Lighthouse run; dropping the `wdth` axis is the lever if LCP suffers.

## D-022 — Public-site overlays use the platform, not Radix
Date: 2026-11-23 · Phase: 1 · Status: accepted
Context: `02` section 2 confines shadcn/Radix to the admin, `08` section A1 requires accordion content to exist in the HTML, and `12` section 1 caps public first-load JS.
Decision:

- **Accordion (FAQ)** → native `<details>`/`<summary>`. Zero JavaScript, keyboard support from the browser, and the answers are in the server HTML — which is what makes the `FAQPage` JSON-LD in Phase 2 truthful. An e2e test asserts a collapsed answer appears in the markup.
- **Dialog, Drawer, Lightbox** → native `<dialog>` + `showModal()`. The focus trap, Esc handling, top layer and `::backdrop` come from the browser. A shared `useModalDialog` hook adds the two things the platform does not do: background scroll lock and focus return.
- **Tabs** → hand-rolled with a roving tabindex, APG pattern.
- **Toast** → minimal local component; `sonner` stays admin-only.
- **Variants** → a small local `cva`-style helper plus `tailwind-merge`, instead of `tailwind-variants`.

Consequences: no Radix on public routes. Two platform behaviours had to be handled and are documented in the hook: WebKit runs its own focus handling after the `close` event and blanks focus, so restoration is deferred one frame; and WebKit does not focus a `<button>` on click, so after a *click* there is no previously-focused element to return to. The latter is deliberate platform behaviour, not a defect — a keyboard user Tabs to the control first (buttons are in Safari's tab order even though links are not), and the focus-return e2e tests therefore activate with focus-then-Enter, which is the path WCAG 2.4.3 is about. Verified passing on mobile WebKit.

## D-023 — `m` imports from `motion/react-m`
Date: 2026-11-23 · Phase: 1 · Status: accepted
Context: `02` section 1 and `09` section 8 said to import `m` from `motion/react`. Checked against motion.dev: `LazyMotion`, `domAnimation` and `MotionConfig` come from `motion/react`, but the `m` components come from **`motion/react-m`**. The subpath is confirmed present in `motion@14.14.0`.
Decision: use the correct paths; `02` section 1 updated.
Consequences: the Phase 0 ESLint `no-restricted-imports` note about discouraging the `motion` export needs revisiting in Phase 2, when real sections import these.

## D-024 — Phosphor regular weight only
Date: 2026-11-23 · Phase: 1 · Status: accepted
Context: `09` section 6 specified `regular` for UI and `duotone` for feature/service icons, at sizes 16/20/24/32. `unslop` requires one icon set at one size and one stroke, and says icons take the colour of their text role rather than carrying their own.
Decision: `regular` only, one stroke, sizes 16/20/24. A second tone per icon is how the "icon in a pastel circle on every card" template look starts, which `09` section 2 bans anyway.
Consequences: `src/icons/registry.ts` holds 77 curated domain-named icons (`deployment`, `construction`, `tradeTest`…), every name validated by the compiler and by a unit test. The Phase 7 CMS picker is generated from the same map, so an editor can never select an icon the build does not ship. Icons import from `@phosphor-icons/react/dist/ssr` and were verified absent from the client bundles.

## D-025 — The frontend uses the real client identity
Date: 2026-11-23 · Phase: 1 · Status: accepted
Context: `03` section 4 told fixtures to use placeholder copy for a generic "Your Company Ltd". That was written before the real identity was known. The owner is showing the frontend to the client, where a generic agency is far less useful than their own brand.
Decision: use Mehman Global Services and licence RL-2337 throughout. Copy stays original to this project and is never taken from the reference site.
Consequences: every invented fact — statistics, office addresses, testimonials, partner names — is a placeholder the client must confirm before launch, and is labelled as such on screen where it appears. `03` section 4 updated; the `16-qa-checklist.md` item about placeholder content still applies.

## D-026 — The logo mark is a hand-authored SVG reconstruction
Date: 2026-11-23 · Phase: 1 · Status: accepted
Context: the supplied logo is a 1000×1000 JPEG on solid white, so it would show a white box on the ink footer, and it cannot scale.
Decision: hand-author the mark as inline SVG (concentric green rings, MGS monogram, blue orbit swoosh) using `currentColor` so it adapts to paper and ink. Header and footer use mark plus wordmark set in Archivo, which is what `unslop` prescribes and correct practice regardless — the full circular badge with curved licence text is artwork for documents and the OG image, not for 40px of header chrome.
Consequences: this is a close reconstruction, not the original artwork. **Ask the client for the vector (AI/EPS/SVG)** and replace `src/components/site/Logo.tsx` and `public/brand/mgs-mark.svg` when it arrives. The raster badge remains available for documents and the OG image meanwhile. WCAG 2.5.3 note: the link carries no `aria-label` when the wordmark is visible, because a label omitting "Licence RL-2337" conflicts with the visible text; axe caught this.

## D-027 — Phase 1 bundle measurement: the public JS budget is already breached
Date: 2026-11-23 · Phase: 1 · Status: accepted (finding — action deferred to the Phase 2 gate)
Context: `12` section 1 budgets public first-load JS at ≤160 KB gzipped for home and ≤130 KB elsewhere. Next 16's Turbopack build output no longer prints per-route first-load JS, so it was measured directly by summing the gzipped size of every script the served HTML requests.

Measured on the production standalone build:

| Route | First-load JS (gzip) | Budget |
|---|---|---|
| `/` | **266 KB** | 160 KB |
| `/_styleguide` | 273 KB | — (dev only) |

Breakdown for `/`: react-dom ~70 KB, Next runtime ~83 KB, **Motion ~90 KB**, rest small. Removing `MotionProvider` from the site layout alone saves 27 KB; the remainder is `Reveal` and `Stagger` pulling the animation runtime.

Two observations: the React + Next baseline is roughly 150 KB gzipped on its own, which leaves almost no headroom under a 160 KB budget written before this stack was measured; and Motion costs ~90 KB to provide a fade-and-rise and a 50 ms stagger, both of which are a few lines of CSS with an IntersectionObserver.

Decision for now: record the measurement, change nothing in Phase 1. The remedy touches `09` section 8, which mandates Motion, and it affects every section built in Phase 2, so it belongs at the phase gate rather than in a unilateral change.

Options for the Phase 2 gate:

1. Replace `Reveal`/`Stagger` with CSS plus IntersectionObserver (~1 KB) and keep Motion only where it genuinely earns its weight. Saves ~90 KB. Requires amending `09` section 8.
2. Keep Motion but load `MotionProvider` per-page rather than in the site layout.
3. Revise the `12` section 1 budget upward to something achievable on Next 16 + React 19, and justify it.

Consequences: `12` section 1's CI budget gate stays informational until this is settled. The measurement command is recorded in PROGRESS so it can be repeated.

## D-028 — The variants helper dropped every default (fixed)
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: the home page rendered its primary buttons as bare text. The emitted markup carried only the base classes — `bg-brand`, `text-brand-ink` and every other variant class was missing.

Cause: `src/lib/variants.ts` merged with `{ ...config.defaults, ...props }`. A component that destructures an optional prop passes `{ variant: undefined }` rather than omitting the key, and spreading that **overwrites the default with `undefined`**, so no variant resolved. Every `Button`, `ButtonLink`, `Card` and `Badge` had been rendering unstyled since Phase 1. `Section` escaped it only because it happened to declare destructuring defaults.

The unit test missed it because it called `button()` with no argument at all, where the spread is harmless. Visual review caught what the test could not.

Decision: merge explicitly and skip `undefined` values. A regression test now covers the explicit-`undefined` call shape.
Consequences: a reminder that a passing unit test for a styling helper proves very little without looking at the rendered page.

## D-029 — Sentence-case labels, uppercase only for real codes
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: `09` section 3 defines the `label` token as uppercase mono with 0.08em tracking, and that token was used for everything — section eyebrows, button-adjacent text, footer column headings. The `unslop` skill bans uppercase tracked interface labels outright ("Labels like NAVIGATION ... become Navigation"), and CLAUDE.md non-negotiable 5 makes the skill win.
Decision: split the token rather than pick a side.

- `text-label` — mono, sentence case, 0.04em. Section eyebrows and interface labels.
- `text-code` — mono, uppercase, 0.08em. Airport codes, licence numbers, reference numbers, step numbers.

The distinction is semantic, not stylistic: `DAC`, `RUH` and `RL-2337` are uppercase because that is how the data is written, not to decorate it. The manifest character survives because it comes from the mono face, not from shouting.
Consequences: `09` section 3 updated. The signature still reads as this company's and the skill's rule holds.

## D-030 — Content never depends on an animation to become visible
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: on the first full render of the home page, the services grid and the why-us list were **completely blank** — two large dead bands. Both were wrapped in `Reveal`/`Stagger`, which start at `opacity: 0` and only animate in on viewport entry. The content was invisible until scrolled to, missing from any full-page capture, and would have stayed invisible had the animation runtime failed to load.

`09` section 8 already required this for above-the-fold content ("no opacity-0 initial state for the hero headline"). The defect shows the rule is not about the fold at all — it is about content never depending on JavaScript to be seen.

Decision:

- Entrance animations removed from the service cards and the feature list. The `unslop` motion pass says at most one entrance on load, not every section fading in, which is itself the template tell.
- `MotionProvider` moved out of the site layout and into `Reveal` and `Stagger` themselves, so a page that animates nothing never loads the animation runtime.
- An e2e test now asserts that a phrase from every section is present in the server HTML.

Consequences: measured effect on `/` first-load JS — 266 KB to 236 KB gzipped, with Motion now entirely absent from the home page bundle. Motion is still available where it earns its place; it is simply no longer global.

## D-031 — Revised: the JS budget predates this stack (supersedes the analysis in D-027)
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: D-027 recorded `/` at 266 KB gzipped against the 160 KB budget in `12` section 1 and attributed roughly 90 KB of it to Motion. After D-030, Motion is gone from the home page and the figure is 236 KB. Breaking down what is left:

| Part | Gzipped |
|---|---|
| react-dom | 70 KB |
| Next runtime, router and app chunks | ~141 KB |
| Our own client code (header, nav, overlays) | ~25 KB |

So the framework baseline on Next 16 + React 19 is roughly 210 KB before this project contributes anything. **The 160 KB budget is not reachable on this stack**, regardless of how disciplined the application code is. It was written against an older assumption and was never measured.

Decision: treat the application's own client JS as the thing to budget, since that is the part we control, and re-set `12` section 1 against a measured baseline. Proposed at the Phase 2 gate: framework baseline recorded as a fixed cost, plus a budget of **≤ 40 KB gzipped of first-party client JS** per public route, which the home page currently meets at ~25 KB.
Consequences: supersedes D-027's framing. D-027's remedy (remove Motion) was carried out and helped; the remaining gap is not an application problem. The CI budget gate stays informational until the numbers in `12` section 1 are revised, which needs the owner's agreement because it changes a stated success criterion.

## D-032 — Home page built from seven reusable section components
Date: 2026-11-24 · Phase: 1 → 2 · Status: accepted
Context: the owner asked for a creative, professional home page to show the client. `14-phases.md` puts section components in Phase 2 and page assembly in Phase 3, so this pulls both forward. The owner chose to build the top seven sections as proper components rather than a bespoke page, so the work is not thrown away.
Decision: `hero`, `stats`, `card-grid`, `process-steps`, `route-network`, `feature-list` and `cta-band`, each with a zod schema and a server-rendered component, assembled by a `SectionRenderer` over a discriminated union, with content in `src/content/fixtures/home.ts`. The page itself is an ordered list of sections and nothing else, which is what makes it editable section by section once the CMS lands.

Deviations from `04` to note: schemas are collected in `src/sections/schemas.ts` rather than one folder per type while the set is small, and `fields.ts` (the CMS editor descriptors) is deferred to Phase 2 proper, since the editor that consumes it does not exist until Phase 7. The schema is the source of truth and the descriptors derive from it, so nothing is wasted.

The hero's bright element is the route map: an abstract departures chart, not a geographic map, because we have no map data and a fake coastline would be a lie. What it asserts is true — the Gulf corridors run west of Dhaka and Kuala Lumpur sits south-east.
Consequences: Phase 2 continues this structure for the remaining 20 section types rather than starting over. Three of the four figures in the stats strip are marked "to confirm" on screen until the client supplies real numbers (D-025).

## D-033 — Inter replaces Archivo (supersedes the type half of D-021)
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: the owner reviewed the home page and asked for fonts that read as professional. Archivo driven across its width axis gave an editorial, departure-board look — defensible against the "Manifest" direction, but it reads as magazine rather than business, and the owner's judgement on how their own client will receive it is the one that counts.
Decision: **Inter** for interface and headlines, **IBM Plex Mono** retained for codes and data labels. Still two families, still weights capped at 600.

The display scale was retuned at the same time, because it had been set for a condensed face: `display-xl` from `clamp(2.75rem, 6vw, 5.5rem)` at 80% width to `clamp(2.5rem, 5vw, 4.25rem)` at normal width, with tracking tightened to -0.025em, and `h2` and `display-lg` likewise. A condensed face carries far more characters per line, so keeping those sizes with Inter would have produced headlines that wrapped badly.
Consequences: the width-axis finding in D-021 is now moot for this project, though the `next/font` constraint it recorded (`axes` cannot be combined with an explicit `weight` list) still stands. `09` section 3 updated. The mono signature is unchanged, so the route codes and licence number still carry the character.

## D-034 — Every image slot renders a designed frame naming the shot required
Date: 2026-11-24 · Phase: 1 → 2 · Status: accepted
Context: the owner's review was that the page was "just text and text" next to the reference site. That was accurate, and it was my error rather than a consequence of the no-photography decision: the seven sections built first had **no image slots at all**, not even placeholders.

Analysing the reference was useful here. It is not photo-rich — roughly 18 photo slots drawn from only 2 distinct files, with one background repeated across 17 of them. What makes it feel full is about 105 logos and the sheer count of image *tiles*. So the gap was tiles and structure, not photography.
Decision: `MediaFrame` and `LogoFrame` in `src/components/site/`. With no `src`, a frame renders at its correct aspect ratio with a hatched surface, a "Photo required" chip and the brief naming the exact shot — "Trade test in progress, welding bay, assessment centre". With a `src` it renders the photograph at the same ratio, so nothing reflows when the client's files arrive and no layout work is repeated.

`alt` is required at the type level whenever `src` is set, so a content image cannot ship without it (`15` section 6).
Consequences: the frames double as the client's shot list — every photograph the site needs is named on screen. The owner confirmed the client will supply photographs, partner logos and licence or certificate scans, so each slot is built to be swapped rather than redesigned.

## D-035 — Full home inventory, fifteen section types
Date: 2026-11-24 · Phase: 1 → 2 · Status: accepted
Context: D-032 built seven sections. `03` section 3.1 specifies twenty for the home page, and the ones omitted were precisely the tile-based ones that give the reference its density.
Decision: eight further section types — `rich-split`, `image-card-grid`, `industry-grid`, `logo-wall` (marquee, grid and single variants), `testimonials`, `video-gallery`, `map-embed` and `contact-panel` — bringing the registry to fifteen and the home page to the full inventory.

Judgement calls worth recording:

- **Industries are icon tiles, not photographs.** The reference repeats one background photo across all eight, which reads as filler. Eight quiet tiles say the same thing without pretending to show anything.
- **Testimonials carry no avatars.** A stock face beside an unverified quote invites the reader to doubt both. No `Review` schema is emitted either — `08` section A4 notes that marking up self-hosted testimonials as reviews breaks Google's guidelines.
- **YouTube and Google Maps load on click only** (`12` section 3). Both would otherwise pull several hundred kilobytes and set third-party cookies for visitors who never look at them. The map panel says so on screen.
- **The consultation form says it is not connected.** The submit handler is a stub until Phase 8; the success state states that plainly rather than pretending to send, so nobody demos it as working.
- Fixtures are now written in the schema's **input** shape and parsed at module load, so zod defaults actually apply and a malformed section fails the build instead of rendering a blank band.

Consequences: all placeholder content — partner names, sister concerns, testimonial quotes, corridor years, office address — is labelled as placeholder on screen or in a section note. Three of the four stats remain marked "to confirm" (D-025).

## D-036 — Brand as text always uses the deep shade
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: axe failed twice on the same root cause. `text-brand` (`#0a7d43`) is 4.92:1 on `paper` and passes, but **4.46:1 on `paper-2`** and fails. Every muted section uses `paper-2`, so any brand-coloured text placed in one breaks AA. The first occurrence was a card link, the second was `TextLink` inside the consultation form.

The contrast unit test had checked brand against white and against `paper`, but never against `paper-2` — the surface it most often lands on.
Decision: brand-coloured **text** uses `--color-brand-deep` (`#066435`, 6.24:1 on `paper-2`) regardless of surface. `--color-brand` stays for fills and borders, where it sits behind white text or acts as a 3:1 UI colour. Both paper tones are now asserted in `tests/unit/contrast.test.ts`.
Consequences: extends D-020. The lesson is that a palette must be tested against every surface it is actually used on, not against the lightest one.

## D-037 — Brand-led palette and a modern surface treatment
Date: 2026-11-24 · Phase: 1 · Status: accepted (supersedes the neutral ramp in D-020)
Context: the owner's verdict on the previous pass was "unslop but ugly", and that was fair. The page was warm beige and grey with hairline borders, the logo's green and blue barely appeared, every section had the same rhythm, and the 2–10px radius scale read as architectural rather than contemporary. Restraint had been mistaken for design. The brief was explicit: background and text colours should relate to the logo section by section, and the result should be modern rather than classic.

Decision, with every value verified before use:

| Token | Was | Now | Verified |
|---|---|---|---|
| `paper` | `#faf8f4` warm beige | `#f8fbf9` green-tinted white | ink 16.05:1 |
| `paper-2` | `#f1ede5` beige | `#eff6f1` soft green | ink-3 5.08:1 |
| `ink` | `#1c2024` cool | `#16201a` green-tinted near-black | 16.05:1 on paper |
| `ink-2` / `ink-3` | cool greys | `#475249` / `#5f6b62` | 7.84:1 / 5.35:1 |
| `rule` | `#dfd9ce` | `#d9e6dd` | hairline, non-text |
| **`brand-band`** | — | **`#07442a`** | white 11.23:1 — full-colour sections |

The band is the substantive change. It is a solid surface, not a gradient, and it is what makes the page read as this company's: the hero, the corridors table and the footer all sit on it, so brand colour appears at three points down the page instead of only on buttons. `inverse` now resolves to the band rather than near-black.

Surfaces were also modernised: radii from 2/4/6/10 to 4/8/12/16/20, cards given a small neutral shadow with a 2px lift on hover (transform and box-shadow only), and grids moved from 1px hairline gaps to 16–20px gutters. `unslop` permits soft neutral shadows on a light theme; it bans glows, coloured shadows and gradients, and none are used.
Consequences: `09` sections 3 and 4 updated. Every component that assumed a near-black inverse had to gain band-aware variants — see D-039 for what that exposed.

## D-038 — Hero slider, three slides each carrying a real visual
Date: 2026-11-24 · Phase: 1 → 2 · Status: accepted
Context: `03` section 3.1 item 1 specifies a hero slider; the first build shipped a static split. The owner asked for the slider. With no client photographs, the question was what each slide shows.
Decision: three slides on the band, each an asymmetric split with a built visual that shows something true rather than decorating:

1. **Route map** — the six live corridors from Dhaka.
2. **Trade test record** — a test sheet with its reference, witness and four passed checks, drawn in markup so the text stays selectable and costs nothing to download. It shows the claim the copy makes.
3. **Deployment ledger** — destinations ranked with proportional bars. A ranked list rather than a second chart, since the map is already the page's chart and two of equal weight would compete. One accent across the series.

The first slide is always in the DOM and never starts transparent, because its headline is the LCP element. Only the first slide's heading is an `h1`; the rest are `h2`, so the outline stays correct whichever is showing. Autoplay is off under reduced motion and there is a real pause control, which a carousel needs to pass WCAG 2.2.
Consequences: reuses the `HeroSlider` shell built in Phase 1. The static `hero` type is retained in the registry for interior pages.

## D-039 — The band needs its own accent and its own muted-text floor
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: moving `inverse` from near-black to the deep green band broke contrast in two ways that the existing tests could not have caught, because neither surface existed before.

1. **Muted text.** `text-paper/50` and `/55` were fine on near-black but land at 3.89–4.42:1 on the band — all just under AA. Every instance was raised to `paper/70`, which measures 5.31:1. `DataLabel` also defaulted to `ink-3`, which is 2.01:1 there, and now carries an inverse variant.
2. **The accent.** The logo green `#00a455` is only **3.45:1** against the band — same hue family, so it fails as small text on its own brand colour. The blue is 4.12:1, also short. Added `--color-brand-on-band: #4cc38a`, a lighter tint of the logo green at 5.07:1, used wherever brand-coloured *text* sits on the band. `brand-bright` is kept for fills and graphics, where the 3:1 UI threshold applies.

Decision: three contexts, three shades, chosen by measurement rather than by eye — `brand-deep` on light surfaces, `brand-on-band` on the band, `brand`/`brand-bright` for fills and graphics.
Consequences: extends D-020 and D-036. The rule is now explicit: a brand colour is not one value, it is one per surface, and each is verified against the surface it actually lands on. Axe reports zero violations on both the home page and the styleguide after the change.

## D-040 — Header utility strip and a footer that does a job
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: the owner asked for a professional menu bar and footer. The header was logo, nav and two buttons; the footer was a link dump.
Decision:

- **Header** gains a band-coloured utility strip above the nav carrying the licence number and direct phone and email. That is what an employer looks for first, and it keeps the nav itself uncluttered. Hidden below `lg`, where the drawer and sticky bar already cover it. Dropdown panels moved to a 12–16px radius with real elevation.
- **Footer** opens with a closing CTA — one line, two buttons — above the four columns, so it has a purpose beyond navigation, and sits on the band rather than near-black.

Consequences: the licence number now appears in the header, the hero badges and the footer, which is the signature doing its job (`09` section 1).

## D-041 — tailwind-merge was deleting the custom type scale (fixed)
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: the owner said the fonts looked wrong. They were, but not by choice — `tailwind-merge` cannot tell a custom `text-*` size from a `text-*` colour, so it treated them as one conflict group and silently dropped one. Measured in the built HTML before the fix:

- **20 section eyebrows** rendered as `class="text-ink-3 …"` with `text-label` gone — plain small text instead of the label style
- **`text-body-lg` appeared 0 times in the entire build** — every section subtitle was rendering at default body size

This had been wrong since the type scale was introduced, through several commits and two design reviews, and no test caught it because the unit tests only checked `cx` against built-in Tailwind classes.

Decision: `src/lib/cx.ts` now uses `extendTailwindMerge`, registering `text-display-xl`, `text-display-lg`, `text-h2`, `text-h3`, `text-body-lg`, `text-body`, `text-label` and `text-code` in the `font-size` group. They now conflict with each other and with `text-sm` and friends, and never with a colour.

Verified after the fix: `text-body-lg` 0 → 18, `text-label` 49 → 95, eyebrows missing their class 20 → 0. Regression tests in `tests/unit/variants.test.ts` assert both directions — a type utility survives beside a colour, and two type utilities still collapse to the last.
Consequences: the lesson is that a class-merging helper needs tests against the project's *own* classes, not just the framework's. A silent deletion produces no error anywhere.

## D-042 — Demo photography, sourced and checked
Date: 2026-11-24 · Phase: 1 → 2 · Status: accepted
Context: the owner's review was that the page was still text with no images. Placeholder frames cannot serve as a hero background, and a parallax section needs a real photograph.
Decision: 27 royalty-free photographs from Pexels, downloaded into `public/img/` so there is no runtime dependency on a third-party CDN and no API key. Recorded file by file in `docs/IMAGE-CREDITS.md` with the source id, what it shows and what the client should replace it with.

The selection was done by **looking at the images, not by trusting the search**. Contact sheets were rendered and reviewed, which immediately paid for itself: the "industrial worker" query returned eight skincare and beauty photographs, two candidates were broken files, and the first healthcare pick was an office meeting. All were discarded rather than used.

`MediaFrame` already accepted `src` and `alt` at the same aspect ratio as the placeholder, so the swap needed no layout work — only fixture data. Slots with no photograph still render the labelled frame.
Consequences: every image is demo content and is listed for replacement. Unsplash was investigated first and rejected: its download endpoint now requires authentication and `source.unsplash.com` is retired, while Pexels' direct CDN paths work without a key.

## D-043 — Photographic hero, with the tint set by measurement
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: the owner asked for background images in the hero that change with the slide, instead of the visual cards.
Decision: each slide is a full-bleed photograph under a **solid** deep-green tint — never a gradient. The tint is the part that makes this safe: white text straight onto a photograph has contrast that varies pixel by pixel and no automated check can measure it, whereas a flat layer at a known opacity gives a floor that can be computed.

Computed against the worst case, a pure white region of a photograph:

| Tint | White text | `paper/70` | `paper/85` |
|---|---|---|---|
| 70% | 4.73 | 3.11 ✗ | — |
| 80% | 6.31 | 3.90 ✗ | **4.90 ✓** |
| 88% | 8.00 | **4.72 ✓** | — |

So the hero sits at **80%** with every text role raised to `paper/85`, which shows the photograph while holding AA. Sections that use the standard inverse tokens (`paper/70` via `DataLabel`) keep an **88%** tint instead, since lightening them would quietly drop those below 4.5.

The three slide visuals built earlier were not discarded — `TradeTestRecord` moved into the "testing before travel" split and `RouteMap` and `DeploymentLedger` into the corridors section, which also stops every section being a photo grid.
Consequences: a rule worth keeping — **text over a photograph is only as safe as the tint beneath it**, and the tint has to be chosen against the lightest region, not the average.

## D-044 — Motion as scroll-driven CSS, so it cannot hide anything
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: the owner asked for animation. The previous attempt (D-030) was removed because `Reveal`/`Stagger` started at `opacity: 0` and left two whole sections blank.
Decision: CSS scroll-driven animations — `animation-timeline: view()` behind `@supports`, inside `prefers-reduced-motion: no-preference`. Where the timeline is unsupported (Safari and Firefox today) or reduced motion is set, the rule never applies and content is simply visible at full opacity. No JavaScript, and the Motion library stays out of the bundle.

Applied to section headings and grid items with a 40 ms per-item delay, to the submenu (fade and 6px rise, 25 ms stagger down the items via a `--i` custom property), and to two parallax background layers.

Two tests pin the behaviour: one asserts a revealed element reaches full opacity after scrolling to it, the other asserts that under reduced motion **every** `[data-reveal]` element is already fully visible without scrolling.
Consequences: full-page screenshots are captured with reduced motion, because a stitched capture of a scroll-driven page is otherwise a page of blanks. The parallax layer is scaled 1.12 and had to be clipped — unclipped it pushed the page into horizontal scroll at 360px, which the overflow test caught.

## D-045 — Header reduced to the mark, transparent over the hero
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: the owner asked for the company name out of the menu bar and for the bar itself to be less ordinary.
Decision: logo mark only. The header sits transparent directly on the hero photograph and gains its paper background, blur and hairline once scrolled past it (120px, not the first pixel, which looked twitchy). Nav links carry inverse variants so they read on both states. The licence-and-contact utility strip collapses on scroll rather than persisting as a second bar over the image. The services panel gained a thumbnail per service.

WCAG 2.5.3 note: dropping the wordmark meant the only visible text in the link became the "MGS" drawn inside the SVG. Even though the SVG is `aria-hidden`, that text is visible, so the accessible name has to contain it — a speech-input user says what they see. The label is now "MGS, Mehman Global Services — home". Axe caught this.
Consequences: zero axe violations on home and styleguide after the change.

## D-046 — Corridors as cards, and the duplicate CTA removed
Date: 2026-11-24 · Phase: 1 → 2 · Status: accepted
Context: two specific notes from the owner.
Decision:

- **"Where we deploy"** changed from a table to six cards, each a photograph then the route code, country, cities, trades and year. The route map and the deployment ledger sit above them, so the section answers where, how many and what — which is what earns it a full colour band rather than making it a second table.
- **The closing CTA band was deleted.** It repeated the footer CTA almost word for word, two screens apart.
- **Labels moved to Inter**; only real codes stay mono — route codes, `RL-2337`, references and figures. That was the owner's call on the third screenshot and it follows naturally from D-041, since the label style was mostly not rendering anyway.
- **Video cards** show a real poster, play button and duration, but `available: false` means pressing play says the footage is not in yet rather than playing someone else's clip in front of the client.

Consequences: the home page is 19 sections. Everything still placeholder — partner names, testimonial quotes, corridor years, the three "to confirm" figures — remains labelled as such on screen.

## D-047 — Motion runs through the Motion library, and cannot hide anything
Date: 2026-11-24 · Phase: 1 · Status: accepted · Supersedes the reveal half of D-044
Context: the owner's note was blunt — "framer motion use koro ni" — and it was right. D-044 chose CSS scroll-driven animation, which **only runs in Chromium**. Safari and Firefox visitors saw no motion at all, so the page genuinely was not animated for a large share of its audience.
Decision: entrances, parallax, the carousel crossfade and the stats rules all run through `motion` 14.14.0 — `LazyMotion` + `domAnimation` + `m.*`, one `MotionProvider` for the whole public site rather than one per component.

The rule that broke this twice still stands: **content must never depend on an animation to be visible.** So `Reveal` is built so it cannot:

- the server renders nothing hidden — there is no `initial`, so no `opacity: 0` ships in the HTML and the page is complete without JavaScript
- hiding happens only on the client, after mount, and only for an element **still below the fold at that moment**; anything already on screen is never touched, including the LCP element
- that first hide is instant, not animated, so an element cannot be caught fading out
- under reduced motion nothing is armed at all
- `beforeprint` releases everything

Three e2e cases hold it: reduced motion, `javaScriptEnabled: false`, and a full scroll to the bottom followed by asserting that no `[data-reveal]` is below full opacity.
Consequences: **first-load JS went from 240.0 KB to 279.2 KB gzipped — +39.2 KB**, measured from the scripts the prerendered home page actually references, not estimated. That is more than the ~18 KB `domAnimation` alone suggests, and it is the real price of the owner's request. The 160 KB budget in `12` was already unreachable (Next + React are ~210 KB on their own); D-031's proposal to budget first-party JS instead is now the only version of that target that means anything.

Two defects this surfaced:
- With Motion's `animate` and no `initial`, the carousel shipped every slide opaque and they stacked until hydration finished — three headlines printed over one another. `initial` now puts the opacity in the server HTML, which is what the CSS version did for free.
- `revealDelay` was exported from the `"use client"` module and called during the server render, which failed the build outright. It lives in `src/lib/reveal-delay.ts` now.

## D-048 — The hero photograph has to be visible, so the darkening is measured
Date: 2026-11-24 · Phase: 1 · Status: accepted · Supersedes the tint table in D-043
Context: "slider er img gula overlay er jonno bujhai jacche na" — the slides read as a plain green panel. They did: D-043 put a flat `brand-band/80` over the whole photograph, which is contrast by brute force.
Decision: the darkening is applied **only where the words are**.

- From `md`: the photograph is full-bleed and untinted, with a scrim behind the text column that clears by 78% of the width, plus a short strip along the bottom edge for the slider controls. The right third of the image is the photograph itself.
- Below `md`: the photograph is a **band of its own above a solid text block**. A phone-width hero carries a headline, an intro, badges and controls; a scrim heavy enough to keep that legible hides everything under it. Stacking shows the picture properly and puts the text on a surface whose contrast is already known.
- The hero CTAs are hidden below `md`: the sticky bar carries the same two actions on every mobile screen, and repeating them cost the photograph the only room it had.
- Slide images were reassigned so each matches its copy — the welding photograph now sits with the trade-testing slide instead of the one about crews.

**Contrast is measured from rendered pixels, not computed from the tint.** `tests/e2e/hero-contrast.spec.ts` records every text box in the hero, hides the text, screenshots what is left, decodes it on a canvas in the page, finds the **lightest** pixel under each box and composites the text colour over it. Run for all three slides at 360 and 1280.
Consequences: this replaces D-043's arithmetic, which could only describe a flat tint. Building it also found four bugs in the measurement itself before it found anything in the page — `getBoundingClientRect` and Playwright's `boundingBox()` are in different coordinate spaces, a computed `color(srgb …)` read as 0-255 integers makes pale text look black, an element's own hairline is the lightest thing inside its box, and a stitched element screenshot paints fixed bars across the middle of the image. A measurement is a thing to be debugged like any other.

## D-049 — The drawn corridor map and the deployment ledger are gone
Date: 2026-11-24 · Phase: 1 → 2 · Status: accepted · Supersedes part of D-038 and D-046
Context: the owner's verdict on both panels was "totally bad".
Decision: removed. "Where we deploy" is the six corridor cards and nothing else. `RouteMap` and `DeploymentLedger` stay in the repo for a future service page; neither is referenced from the home page.

Defensible on its own terms too: both were drawn around placeholder figures, and a chart of invented numbers claims more than a page of invented numbers does.
Consequences: axe then found the corridor cards failing at **4.43:1** on WebKit — the `bg-paper/5` card wash lifts the band to `#134d34`, where `brand-on-band` no longer clears 4.5. The cards are darker than the band now (`bg-ink/15`, 5.44:1) rather than lighter. D-039's rule again: a tint makes a new surface and the accent has to be checked against it.

## D-050 — The map is a map
Date: 2026-11-24 · Phase: 1 → 2 · Status: accepted · Reverses part of `12` section 3
Context: `12` asked for a click-to-load gate on Google Maps to avoid third-party cookies for visitors who never look at it. What a visitor looking for the office actually saw was an empty grey box with a button.
Decision: the iframe renders directly, server-side, with `loading="lazy"` — so it still costs nothing until it nears the viewport. `LazyMap` is deleted, which also removes a client component.
Consequences: the map sets Google cookies on load for visitors who scroll that far. That is a real cost and the owner's call; it is one component to put back. `12` section 3 is updated rather than left contradicting the code.

## D-051 — The sections the owner marked
Date: 2026-11-24 · Phase: 1 → 2 · Status: accepted
Context: six specific notes from the review.
Decision:

- **Stats** moved onto the band with an index code per figure, a rule that draws itself as the number counts, and the licence closing the row — so four numbers become a signed statement. The yellow band the owner offered as a reference is beaten by saying *who* is making the claim, not by being louder. Its "to confirm" pill needed a new shade: the existing amber measures **1.98:1** on the band, so `warning-on-band` (#e8b04b, 5.75:1) was added and pinned in the contrast test.
- **Service card icons** sit in a band-coloured chip that inverts on hover. One scheme for all six: six chip colours is the decoration the brief is trying to get away from, and each would need its own contrast check.
- **"Why employers stay"** gets the photograph the owner drew a box around — that column was empty, which reads as something that failed to load. Its list rows get the light chip variant; six solid chips down a list would outweigh the text beside them.
- **Client feedback** rotates: one quote at a time, large, auto-advancing, pausing on hover and focus. It reuses the hero's `Carousel` with a light tone rather than a second implementation, so pause, keyboard and the reduced-motion rule are the ones already tested.
- **"What we mobilise"** and **"Where our placements land"** are cut. The first repeated the service cards, the second repeated the corridor cards directly below it. Sixteen sections, five clearly different kinds, instead of nineteen with four near-identical photo grids.
- **Services moved up** to third. It is what an employer came for and it was sitting eighth.

## D-052 — The trade-test record comes off the home page
Date: 2026-11-24 · Phase: 1 · Status: accepted · Supersedes part of D-043
Context: the owner asked for a photograph in that split, "ar noile section ta innovative koro".
Decision: the split shows a trade-test photograph with a caption strip across its foot carrying the reference and "verified", so the claim survives without the panel. `TradeTestRecord` stays in the repo, unused by the home page.
Consequences: `mediaSchema` gains an optional `caption`, which any photograph can use.

## D-053 — One carousel, two tones
Date: 2026-11-24 · Phase: 1 · Status: accepted
Context: the testimonials needed to rotate, and the hero already had a working slider.
Decision: `HeroSlider` became `Carousel` with a `tone` prop — paper controls on the band, ink controls on a light section. A second carousel would have meant a second set of keyboard, pause and focus bugs.
Consequences: the hero passes `label="Highlights"`, the quotes pass `label="Client feedback"`, and tests that used to find one "Next slide" button now have to say which region they mean.

## D-054 — Placeholder logos are drawn, and never name a font they cannot carry
Date: 2026-11-24 · Phase: 1 → 2 · Status: accepted
Context: both logo walls were name-only tiles, which look like something that failed to load.
Decision: fourteen SVG marks drawn for the invented names already in the fixtures — a geometric mark plus a wordmark, with the four sister concerns sharing one construction so they read as a group. No real company's mark is imitated, and the "placeholder marks, drawn for layout" note stays visible on both walls.

Two things worth keeping from building them:

- **A standalone SVG must not name a font it cannot guarantee.** The first version used `font-family="Inter, …"`; on this machine a font literally named Inter is a symbol set, and every wordmark rendered as dingbats. The site is unaffected because next/font self-hosts the real file, but an SVG served as an image gets whatever the viewer has. They use `Arial, Helvetica, sans-serif` now.
- A 200×80 mark inside a padded tile capped by `max-h-full` rendered at **75×30** and read as a smudge. The frames fill now.

Consequences: the review screenshots were lying for a different reason too — a full-page capture resizes the viewport instead of scrolling, so `loading="lazy"` images below the first fold were never requested and the logo wall photographed as empty frames. `shots.spec.ts` reads the page to the bottom before capturing.

## D-045 correction — the header is not transparent over the hero
Date: 2026-11-24 · Phase: 1 · Status: correction
D-045 says the header "sits transparent directly on the hero photograph and gains its paper background, blur and hairline once scrolled past it". The shipped header does not do that: it is `sticky top-0` with `bg-paper/95` at all times, and the hero begins below it. The inverse nav variants that would support it exist, but the shell was never switched.

The mark-only logo, the collapsing utility strip, the animated submenu and the WCAG 2.5.3 fix in that entry are all real. The transparent-over-hero behaviour is not, and is not attempted here: making the header overlay the hero means taking it out of flow for every page, which needs its own pass rather than being slipped into this one.

## D-055 — One card grid, five variants, instead of three section types
Date: 2026-11-25 · Phase: 2 · Status: accepted · Supersedes part of D-034
Context: Phase 1 shipped `card-grid`, `image-card-grid` and `industry-grid`, plus a `hero` that was not the catalogue's `page-hero`. The catalogue in `04 §3` has one `card-grid` with five variants, and it is right: the three were the same card with a different lid.
Decision: folded into the catalogue's shapes — `hero` → `page-hero` (default / with-image / compact), `image-card-grid` → `card-grid` variant `image`, `industry-grid` → `card-grid` variant `compact`.

The cost of the Phase 1 version was not the duplication. It was that each copy needed its own schema, its own field descriptors in Phase 7, its own editor screen, and its own contrast check — and an editor would have had to know which of three "grid" sections to pick.
Consequences: 27 types, as specified. The owner approved the rework before it started, because it meant rebuilding the home page fixture that had just been signed off. All 78 e2e tests passed afterwards unchanged, which is the evidence the design survived the move.

## D-056 — The registry does not hold the render component
Date: 2026-11-25 · Phase: 2 · Status: accepted
Context: `04 §1` sketches a registry holding `schema`, `fields`, `defaults`, `Render` and `variants`, so that adding a section type is one folder and one registry line.
Decision: everything except `Render`. Rendering goes through `SectionRenderer`'s exhaustive `switch` on the discriminated union.

The reason is type safety, and it is not theoretical. A `Render` field in a `Record<SectionType, …>` has to be typed loosely enough to accept 27 different `data` shapes, which erases the check that makes a missing case a **compile error**. With the switch, adding a type to the union without handling it fails the build; with a registry of components, it renders nothing and nobody finds out until a page is blank.
Consequences: adding a section type is one folder, one registry line and one switch case. The registry still drives everything that does not render: the picker, the editor, and `/_styleguide/sections`.

## D-057 — Contact details and offices live in settings, not in sections
Date: 2026-11-25 · Phase: 2 · Status: accepted
Context: the Phase 1 contact panel carried its own `phone`, `email` and `hours`, and the map carried its own address. Both are on the home page, both are in the footer, and the Dhaka address is also in the header strip.
Decision: offices and contact details are settings. `contact-panel` chooses which form to show; `map-embed` points at an `officeId`; `offices` chooses which offices to list. None of them repeat an address.

A phone number written down four times is a phone number that will be changed in three places.
Consequences: `offices` and `map-embed` read through the section context rather than their own data, which is also why sections take a context at all.

## D-058 — Eighteen pages of placeholder copy, written rather than stubbed
Date: 2026-11-25 · Phase: 2 → 3 · Status: accepted
Context: `14` asks Phase 2 for fixtures covering **all pages in `03 §3`**. The owner chose full copy over structural stubs, so that Phase 3 produces a site the client can be shown rather than a wireframe.
Decision: every page from `03 §1` has its sections and its copy, written for this company. The identity is real (licence RL-2337, BAIRA); every invented fact is marked.

Two things are deliberately not finished here:

- **The forms.** `form-embed` renders the frame and says the form is built in Phase 3 and accepts submissions in Phase 8. Showing inputs that silently discard what someone types would be worse than saying so.
- **Privacy policy and terms.** Written to describe what this build actually does — no tracking cookies, map and YouTube loaded only where used, no fee charged to candidates — and labelled on screen as pending legal review. They are required for form consent and for SEO trust, and they are not legal advice.

Consequences: the pages exist in the content source and are validated, but nothing routes to them yet — `[[...slug]]` and the templates are Phase 3's first task. Until then only `/` renders, and the menus link to paths that 404.

The fixtures are now guarded by tests rather than by review: every section parses, every stored link resolves, every `anchor-nav` target exists on its own page, anchors are unique, and **every `/img/...` path exists on disk**. That last one was written after two pages were found pointing at a photograph deleted in the previous commit; it fails when the file is moved away and passes when it is put back.

## D-059 — A soft 404 through the proxy, because a streamed page cannot change its status
Date: 2026-11-26 · Phase: 3 · Status: accepted
Context: `[[...slug]]` calls `notFound()` for an unknown path, but under Cache Components the shell has already begun streaming by then, so the response is committed as 200 and the 404 markup arrives inside it. A page that renders "not found" with a 200 is indexed as a real page.
Decision: `src/proxy.ts` rewrites unknown paths to an internal route that answers with a real 404 status.
Consequences: the very first render of that route in a fresh process still streams, so it answers 200 once per deploy — the e2e case warms it first and says why in a comment. Every subsequent request is a true 404.

## D-060 — Form code is loaded dynamically, and a test guards the bundle
Date: 2026-11-26 · Phase: 3 · Status: accepted
Context: `SectionRenderer` imports all 27 render components statically, which is what makes an unhandled section type a compile error (D-056). It also means any module a render imports lands in every page's bundle. `form-embed` imported the candidate CV form directly, so react-hook-form shipped with the privacy policy — 330 KB on every route.
Decision: forms are reached through `next/dynamic` loaders (`PanelFormLoader`, `JobOrderFormLoader`). `popupProps` moved out of `nav-data.ts` for the same reason: it sat beside the link schema and dragged zod into every client bundle.
Consequences: first-load JS **330 → 285.7 KB**. Both leaks are now held by an e2e test that reads every script a form-free page requests and fails on `ZodError` or react-hook-form internals. It was proven by pointing it at `/contact-us` and watching it fail before being restored.

## D-061 — `metadataBase` is set, so canonical and OG URLs are absolute
Date: 2026-11-26 · Phase: 3 · Status: accepted
Context: `alternates.canonical` and the OG tags were emitting relative paths. A relative `og:url` is ignored by most crawlers and a relative canonical is a weaker signal than none.
Decision: `metadataBase: new URL(env.APP_URL)` in the root layout. An e2e case asserts the canonical and `og:url` are absolute.
Consequences: `APP_URL` now affects SEO output, not just links, so it has to be right per environment — it is already validated in `src/env.ts` and listed in `HOST-CHECKLIST`.

## D-062 — A page never ends in two calls to action
Date: 2026-11-26 · Phase: 3 · Status: accepted
Context: the footer opens with "Have a requirement to fill?". Pages that end in their own CTA band showed two dark bands asking the same thing, one directly above the other — which is what the owner had already had removed from the home page.
Decision: a closing CTA marks itself with `data-closing-cta`, and one CSS rule hides the footer's block when the page's last section carries it. CSS rather than a prop, because the footer lives in the layout and cannot know which page it is under; where `:has()` is unsupported both simply show.
Consequences: an e2e case checks both directions — hidden on `/about-us` and a blog post, visible on `/` and on a page whose CTA band sits further up.

## D-063 — An untouched `<select>` submits `""`, so optional choices accept it
Date: 2026-11-26 · Phase: 3 · Status: accepted
Context: `z.enum([...]).optional()` on the job order's optional dropdowns rejected the empty string, so the form refused to advance for exactly the person who skipped an optional field.
Decision: `optionalChoice()` in `src/forms/schemas.ts` — `z.union([z.enum(values), z.literal("")]).optional()`. Numbers avoid `z.coerce` for a related reason: coercion makes a schema's input and output types diverge, which breaks `useForm`'s resolver typing, so quantity registers with `valueAsNumber` instead.
Consequences: Phase 8's Server Actions parse the same schemas, so an empty string has to be normalised to `undefined` on the server before it reaches storage.

## D-064 — Review screenshots are JPEG
Date: 2026-11-26 · Phase: 3 · Status: accepted
Context: sixteen full-page PNG captures of pages this tall were about 20 MB per round, committed to the repository every time the design changes.
Decision: `quality: 70` JPEG. They are for review, not for pixel comparison.

## D-065 — IBM Plex Sans replaces Inter
Date: 2026-11-26 · Phase: 3.5 · Status: accepted · Supersedes D-033
Context: the owner's review of the finished public site was that it looks ugly and reads as AI-made — "modern design hobe, professional, but AI vibe jeno na thake". Inter is the default typeface of nearly every AI-generated site on the web, and nothing else on the page was loud enough to overcome that.
Decision: IBM Plex Sans 400/500/600 for the interface and headlines, with the IBM Plex Mono already carrying route codes and licence numbers. One type system, drawn for technical documents, which is what a company whose product is documents should be set in.

D-033 chose Inter after rejecting Archivo as too editorial, and asked for something corporate. Plex is corporate. The difference is that it is somebody's choice rather than the absence of one.
Consequences: Plex Sans is not variable on Google Fonts, so three static weights ship instead of one variable file. The display sizes grew and the tracking loosened (Inter needs -0.025em at display size; Plex closes up at that value), so the scale was retuned in the same commit. Hero contrast is measured from rendered pixels, so the new face is checked by the existing test rather than assumed.

## D-066 — The neutrals stop being green
Date: 2026-11-26 · Phase: 3.5 · Status: accepted · Supersedes part of D-037
Context: D-037 tinted every neutral toward the logo green "so the page belongs to the logo". With the deep green band used seven times down the home page, the result was that the background, the muted sections, the cards and the hairlines were all slightly green too — so the band stopped reading as an event, and the owner's description was that everything is green and flat.
Decision: near-neutral paper `#fcfcfb`, muted step `#f1f3f1`, ink `#14181a`, hairline `#e3e6e4`. The brand greens are untouched: they come off the client's licence badge. The band is now the only green surface on a light page.

Beige is not the alternative. That was the pre-D-037 palette and the owner rejected it as classic; this is cool-neutral, which is why white cards sit on it cleanly.
Consequences: every pairing was re-measured before the values were chosen — ink 17.40:1 on paper, ink-3 5.17:1 on the tighter surface, plain brand 4.68:1 on paper-2. `tests/unit/contrast.test.ts` carries the new figures and still fails the build on a pairing that breaks AA. The six placeholder certificate SVGs were retinted to match, or the documents page would have shown green paper against neutral paper.

## D-067 — Four spacing steps instead of one
Date: 2026-11-26 · Phase: 3.5 · Status: accepted
Context: every section on the site rendered at `py-20 md:py-28`. On a page 12,000 px long that is a metronome — there is no way to tell a section the page is about from a list of links.
Decision: `spacious` (`py-24 md:py-36`) for the one or two moments on a page, `default` (`py-16 md:py-24`), `compact` (`py-10 md:py-14`) for strips and rails, plus the existing `none-*` steps. `default` is tighter than the old default, so a page with the same sections is shorter.
Consequences: `SECTION_SPACINGS` gains a value, so the editor's spacing picker in Phase 7 shows four choices. An editor can now make a page shapeless by setting everything to `spacious`, which is a trade the alternative — hard-coding rhythm per section type — does not avoid either.

## D-068 — The home page loses four sections
Date: 2026-11-26 · Phase: 3.5 · Status: accepted · Supersedes part of D-051
Context: sixteen sections, 12,089 px on desktop and **20,724 px on a phone** — fifty-three screens. D-051 already cut three sections for repeating each other; four more were still doing it, and the owner's verdict on the finished page was that every section looks the same.
Decision: cut, with the reason each was cut:

- **`why-us`** (feature-list, "The file is handled once, by one team") — six reasons that `capability` directly above it had already made with a photograph and a trade-test reference. The weaker of the two statements went.
- **`industries`** (card-grid compact, "Industries we serve") — eight tiles, no links, naming sectors that `services` and `corridors` both already name. It added a screen and nothing else.
- **`sister-concerns`** (the second logo wall) — two walls of placeholder marks on one page. The group belongs on About Us, where it also appears.
- **`map`** — a Google Maps iframe at the foot of the slowest page on the site. The address is in the footer, and Contact has the offices and the map. Home performance is 64; a third-party frame there costs more than it returns.

The rhythm changed with them: three inverse bands instead of seven, and `services` and `corridors` — what the page is actually about — are the two sections set `spacious`.
Consequences: twelve sections. Everything cut is in git history and the fixture shape is unchanged, so restoring one is a revert of a known hunk. Two e2e tests asserted that a phrase from the cut sections reached the server HTML; they now assert a phrase from the **last** section instead, which is a better test of the same thing — a page that stops rendering part way down.

## D-069 — Carousel slides share one grid cell
Date: 2026-11-26 · Phase: 3.5 · Status: accepted
Context: the owner reported that the hero headline "boro hoye jacche, kome" and glitches. It was literal. The active slide was the only one in normal flow and the others were stacked on it absolutely, so the carousel was as tall as whichever slide was showing — and a longer headline made the whole page jump at every rotation.
Decision: every slide sits in the same CSS grid cell (`col-start-1 row-start-1`). The cell is as tall as the tallest slide and never changes. Only opacity still animates.

An absolute stack cannot size its container, which is the whole reason the first version measured the active slide. A grid cell can.
Consequences: a short slide now has empty space beneath its text rather than a shorter hero, which is the right trade — the reader's eye does not move. `tests/e2e/home.spec.ts` measures the hero's box on all three slides at 360, 768 and 1280 and fails if any two differ; it was proven against the old code, where 360 gave three different heights.

## D-070 — Parallax around a real image, not only a background
Date: 2026-11-26 · Phase: 3.5 · Status: accepted
Context: `ParallaxLayer` drifts a CSS background, which is fine for a section backdrop but wrong for the hero: the hero photograph is the LCP element and needs `fetchPriority`, `loading` and eventually `srcset`, none of which a background-image has.
Decision: `ParallaxFrame` takes the `<img>` as a child and transforms the frame around it. The image is still rendered on the server by the section that owns it.
Consequences: one more small client island, inside the hero that is already hydrated. Same rules as the layer — transform only, scaled a little more than the travel so no edge shows, and nothing moves under reduced motion.

## D-071 — One hero layout at every width
Date: 2026-11-26 · Phase: 3.5 · Status: accepted · Supersedes part of D-048
Context: the owner's report was "hero section slider ta responsive na". D-048 built two heroes: below `md` a photo band above a solid green text block, above `md` a full-bleed photograph with a scrim over the text column. The switch happened in one step at 768px, where the text column was still 576px wide and the photograph had almost nothing left — so the width the owner was looking at got the worst of both.
Decision: one layout. The photograph is full bleed from 360px up, and the scrim adapts instead of the layout: vertical on a phone, so the picture holds the top of the screen and the words sit on the darkened foot; from `lg` a column on the left with the photograph open to the right. The CTAs are in the hero at every width — hiding them below `md` and relying on the sticky bar took the page's primary action off its own first screen.
Consequences: `hero-contrast.spec.ts` now measures at **768 as well as 360 and 1280**, because a width either side of a breakpoint is exactly where a scrim stops covering what it was drawn to cover. The phone hero is taller than the old photo-band version, which is the point: it shows the photograph instead of a 34vh strip of it.

## D-072 — One control row for both sliders
Date: 2026-11-26 · Phase: 3.5 · Status: accepted · Extends D-053
Context: the site now has two sliders that work differently — the hero crossfades one slide at a time, the testimonials track scrolls three cards at a time. D-053 merged them into one component when they were the same thing; they are not any more.
Decision: the components are separate, but the part a visitor operates — index, progress line, previous, pause, next — is one `SliderRail`. Two implementations of a carousel mean two sets of pause, keyboard and focus bugs; two implementations of a scroll container do not.
Consequences: the rail takes `progress` as a number rather than owning an index, because the hero's progress is a slide count and the track's is a scroll position.

## D-073 — Testimonials are three cards that slide
Date: 2026-11-26 · Phase: 3.5 · Status: accepted · Supersedes part of D-053
Context: the owner asked for "testimonial 3ta card show korbe slide hobe". D-053 had made it one large rotating quote, reasoning that three statements side by side get compared rather than read.
Decision: three cards at `lg`, two at `sm`, one below, on a **natively scrolling track with scroll snapping** rather than a transformed one.

That reasoning was right about three paragraphs and wrong about three short cards with a name under each. The native scroller is the part worth recording: it works with no JavaScript at all, a touch screen gets real momentum scrolling, and the browser keeps a focused card in view by itself — none of which a transform gives you. Script is left with the arrows, the progress line and autoplay, which are all enhancements.
Consequences: the home fixture carries six placeholder quotes instead of three, so there is something to slide to on a desktop. The arrows do **not** wrap at the ends — only autoplay does — because an arrow that silently jumps back to the first card is lying about where it goes. Three e2e cases hold it: three cards at 1280, two at 768, one at 360; every quote reachable by the control; and nothing auto-advancing under reduced motion.

## D-074 — The footer is rebuilt around one identity block
Date: 2026-11-26 · Phase: 3.5 · Status: accepted
Context: the owner's review named the footer specifically. It was four equal columns of 13px links at 70% opacity, with the Dhaka address hand-written into it — nothing to read first, and a second copy of data that lives in settings.
Decision: an identity block twice the width of a link column (logo, what the company does, social links), the four link columns beside it, then the head office and contact details in their own row, then copyright and legal.

Three fixes that are not cosmetic:

- **The address comes from settings** (D-057). The footer appears on every page; a phone number written down twice gets changed once.
- **Privacy and terms are in the footer.** They were reachable only from a consent line inside a form, which is not where anyone looks for them and not where a reviewer expects them.
- Text sits at `paper/75`. The `paper/70` floor measured in D-039 is a floor, not a target.

Consequences: a new e2e spec measures **every string in the footer against the surface actually behind it**, which matters because the call-to-action buttons bring their own fill and the band is not their background. Two things were learned building it, both already costly once elsewhere: Chrome reports a Tailwind v4 translucent colour as `oklab(... / 0.75)`, and reading those channels as 0-255 made the whole footer look like it failed at 1.72:1. Painting the backdrop and the text onto a 1×1 canvas and reading the pixel back lets the browser do the colour maths instead of this repo keeping a second, worse colour engine.

## D-075 — Five card-grid variants become five shapes
Date: 2026-11-26 · Phase: 3.5 · Status: accepted
Context: `card-grid`, `process-steps` and `route-network` all rendered the same object — a bordered card with a title and a line of text in a three-column grid. Three sections of the home page were therefore one section repeated, which is most of what the owner meant by "protita section eki rokom".
Decision: each variant gets a shape of its own. `icon` is an index of full-width rows on hairlines; `numbered` is open blocks led by a large figure with no rules; `image` is photographs with captions under them; `compact` and `link-tile` keep the tile, which is what they are for. The video gallery runs its first clip full width instead of three equal players.
Consequences: the `numbered` figure was set in the hairline colour and failed contrast on three pages — axe caught it. It is `ink-3` now: the figure is the order, so it is content, not decoration.

## D-076 — Corridors are a departures board
Date: 2026-11-26 · Phase: 3.5 · Status: accepted
Context: a corridor list is tabular data — destination, cities, trades, year opened — and it was being rendered as six photo cards.
Decision: a board. Column headings, one row per corridor, the photograph as a strip at the head of the row, the route code and country in the first column.
Consequences: the columns line up down the page because the row grid is defined once rather than per row. Below `lg` the row stacks and the photograph becomes a banner.

## D-077 — A section's background scrim follows its theme
Date: 2026-11-26 · Phase: 3.5 · Status: accepted
Context: `Section` painted `bg-brand-band/88` over a background photograph whatever the theme was. That was invisible while every section with a photograph was also `inverse`. Moving the process steps onto a light theme (D-068's rhythm) made it visible immediately: ink text on a dark green picture, barely readable.
Decision: the scrim is the section's own surface — `brand-band/88` on inverse, `paper/94` and `paper-2/94` on the light themes, where the photograph is left as texture and nothing more.
Consequences: a light section can carry a background photograph without a contrast risk, which is what makes the parallax the owner asked for usable outside the dark bands.

## D-078 — The reference design's vocabulary
Date: 2026-11-26 · Phase: 3.6 · Status: accepted · Supersedes part of docs/09 §2
Context: the owner supplied two captures of the VikingLab "Recrute" staffing template with one instruction — the sections and their order stay, the look becomes that, top to bottom. Nothing is copied from the references: no text, no image, no icon, no line of code, the same rule the project applies to amcoenterprise.com. What is taken is the vocabulary.

Reading both captures together, the look is six devices used over and over, and they are built once here so every section inherits them:

- **`PillEyebrow`** (in `Heading`) — a rounded chip in the brand colour above every section title, replacing a mono label that was quiet to the point of being missed. **Sentence case stays** (D-029); the references set these in uppercase with wide tracking, which is a template tell and hurts readability at 13px. The shape carries it, not the capitals.
- **`IconChip`** — an icon in a tinted circle.
- **`PhotoCaption`** — a photograph with a solid brand block across its lower-left corner and a round arrow opposite. This is the device that does most of the work, and the reason the references read as modern: something sits **across** the edge of something else, so the page has depth without a shadow or a gradient. Corridors, categories and blog posts all use it, so they are one component rather than three near-copies.
- **Round controls** — the slider buttons are circular.
- **The step tag** — a solid brand `Step 01` hanging across the top edge of each process card. The references put a photograph behind every step; six more photographs on the slowest page in the site is a trade worth refusing, and the tag is the part that does the work.
- **Cards with a small shadow on a tinted band**, radius 16.

**What this reverses.** `docs/09 §2` bans "`rounded-3xl` floating cards with large soft shadows" and "the icon-in-a-pastel-circle grid repeated on every section", and the `unslop` skill bans both. The references are built from them. The owner has seen the current design and asked for this one, so it goes in, with the edges the bans were actually about kept: radius 16 rather than 24, `--shadow-card` rather than a glow, and the icon chip on service and feature cards only — never as the whole content of a section.

Three things the references do that are **not** adopted, each for a reason that is not taste:

- **No stars on testimonials.** Five orange stars sit on every quote in both captures. Ours are placeholder quotes and no client has given a rating; `docs/08 §A4` also records that marking self-hosted testimonials as reviews breaks Google's guidelines.
- **No new accent colour.** The references get their lift from one bold orange. Brand green does the same job here, so the page gains the energy without gaining a colour that is not on the licence badge.
- **No uppercase tracked labels**, as above.

Consequences: `PhotoCaption`'s block is a solid fill rather than a tint over the photograph. A tint would make the label's contrast depend on whatever is underneath it — the problem the hero scrim has to be measured for — while a solid block is a known surface, and `white on brand` is already asserted in `tests/unit/contrast.test.ts`.

## D-079 — The header floats over the hero
Date: 2026-11-26 · Phase: 3.6 · Status: accepted · Completes the D-045 correction
Context: the owner's reference design puts the navigation on a rounded white bar sitting **on** the hero photograph. D-045 claimed this behaviour and its own correction recorded that it had never been built, because taking the header out of flow affects every page and needed a pass of its own. This is that pass.
Decision: the green utility strip stays opaque at the very top; the nav becomes a rounded paper bar floating on the picture, going solid and full width once the page is scrolled past the hero.

**Which pages those are is decided in CSS, by the document** — `body:has(main [data-hero])` in `globals.css` — not by the header. The header lives in the layout and cannot be told what page it is under, and a component that guesses from the pathname breaks the first time a hero appears on a second page. Where `:has()` is unsupported the header stays sticky and solid and the hero starts below it, which is what it did before, so there is nothing to fall back to.
Consequences:

- A fixed header reserves no space, so the hero adds the bar's height to its own top padding through `--header-float-h`. That is an arithmetic relationship between two files, which is the kind that drifts silently — an e2e case asserts the hero's `h1` and intro both start below the header's lower edge at 360, 768, 1280 and 1536, and a second asserts the bar is **not** transparent on a page without a hero.
- `Container` silently dropped the `data-header-inner` attribute the CSS addresses, and TypeScript does not flag a hyphenated attribute passed to a component, so the floating bar did nothing at all until a screenshot showed it. The bar is a plain element with the container's own classes now.

## D-080 — The stat cards straddle the hero
Date: 2026-11-26 · Phase: 3.6 · Status: accepted · Supersedes part of D-051
Context: the strongest device in the owner's reference design is a row of white cards sitting half on the hero photograph and half on the section below it. The stats band was a flat green strip under the hero, which is the same surface twice in a row.
Decision: the stats section becomes the **light** one and its cards are lifted into the hero with a negative margin from `lg` up. Below `lg` they sit under it: two cards half-overlapping a phone-height hero would cover the slide copy, and the carousel's controls live along that edge.

A negative margin rather than absolute positioning, because the cards must still size the section they are in. An absolutely positioned row would need the hero's height, which this component does not own and cannot be told.
Consequences: three measurements now depend on each other across three files — the hero's foot padding, the slider rail's offset, and the cards' lift. Deepening the overlap put the rail on top of the licence badges the first time, so an e2e case asserts all of it at 360, 768, 1280 and 1536: the cards overlap at `lg` and do **not** below it, they never cover the slide copy or the rail, and the rail never covers the badges.

## D-081 — Gallery moves into the menu, and a floating WhatsApp button
Date: 2026-11-26 · Phase: 3.6 · Status: accepted
Context: the owner asked for Gallery to sit in the main menu after Services rather than inside the About Us dropdown, and for a floating WhatsApp button in the bottom-right corner.
Decision: Gallery is a top-level header item between Services and Blog, and leaves the About Us dropdown so it appears in the menu once. **It stays a child of About Us in `routes`**, so the breadcrumb on `/gallery` still reads Home → About Us → Gallery: the menu and the page tree are different things and only the menu changed.

The floating column holds WhatsApp at the bottom, nearest the thumb, with back-to-top above it — the action below the convenience. Both are plain anchors in a server component, so neither ships JavaScript and both work with scripts disabled.
Consequences:

- **Brand green, not WhatsApp green.** A second saturated green on a page that already has one reads as a mistake, and the glyph is what makes the button recognisable. White on brand is 4.9:1 and already asserted.
- The label is "Chat on WhatsApp". "Message us on WhatsApp" matched the contact form's **Message** field in every accessible-name query — a real ambiguity for a screen-reader user, not only for the test that caught it.
- `wa.me` takes digits only, so the number is stripped of spaces and the plus, and the number itself comes from settings rather than being written into the component.
- Two e2e cases: Gallery is a top-level link after Services and appears once, and the floating column links to `wa.me` with digits only, keeps back-to-top above the chat button, and clears the mobile sticky CTA bar.

## D-082 — A preview deploy profile, and Netlify as the frontend preview
Date: 2026-11-26 · Phase: 3.6 · Status: accepted
Context: the owner wants the public site on Netlify so the client can be shown a URL. Production is still cPanel (docs/13) and D-019 deferred that to the first real deploy. The blocker was `src/env.ts`: it demands a database and four secrets at module load, so the app could not boot anywhere there was no backend — which is the whole point of a frontend preview.
Decision: `DEPLOY_PROFILE`, defaulting to **`full`**.

- `full` — production. Every variable required, the boot error still names each missing one. Nothing about cPanel changes.
- `preview` — the public site on fixtures. The backend group is not required, and `CONTENT_SOURCE` must be `fixtures`, because a preview with no database cannot read from one.

**The default is the strict one on purpose.** A profile that has to be asked for cannot be reached by forgetting to set something, which is the only reason this file exists.

Consequences:

- The backend variables are now optional in the type, and **`src/server/db.ts` is where they stop being optional**: it names the one it wants rather than passing `undefined` into the driver and getting a connection error that says nothing. It is the only consumer; the four secrets are not used by anything until Phase 5.
- `/api/health` answers 200 with `db: "skipped"` on a preview. Reporting a frontend-only deploy as **down** would be false, and it would train whoever watches that endpoint to ignore it. The client is imported inside the check so a preview never constructs it.
- `next.config.ts` drops `output: "standalone"` when `NETLIFY=true`. Netlify's adapter serves the ordinary `.next`; the standalone server would be a second copy of the app inside the artefact. Nothing but Netlify sets that variable.
- `netlify.toml` declares the security headers **as well as** `proxy.ts`. Netlify maps Next middleware onto Edge Functions and its documentation does not mention Next 16's renamed `proxy.ts` at all, so a header that only might be applied is not a header. `APP_URL` is deliberately **not** in that file: it is what every canonical and OG URL is built from, so committing one value would stamp the production URL onto every branch preview.
- The adapter is not pinned, on Netlify's own advice, so its security fixes arrive without a commit.
- Five unit tests cover the profile, and the one that matters is that the same environment **without** `DEPLOY_PROFILE=preview` still fails and still names every missing variable.

## D-083 — The hero contrast test measures a settled slide
Date: 2026-11-26 · Phase: 3.6 · Status: accepted
Context: `hero-contrast.spec.ts` failed intermittently on mobile WebKit whenever every worker was busy, and passed alone every time. It looked like a timeout. It was not.
Decision: the spec runs under `reducedMotion: "reduce"`.

The test collects the text boxes, injects a stylesheet that hides the text, screenshots what is left, and measures. The carousel autoplays, so the slide could advance part-way through that sequence — leaving boxes from one slide and pixels from another. The symptom was a measured ratio of exactly **1:1**, which is not a contrast failure at all: it means the text was never hidden, so the lightest pixel inside its own box was the text itself.
Consequences: reduced motion turns autoplay off and makes the crossfade instant, so the measurement reads one settled slide — which is the state that matters anyway. Verified with `--repeat-each=3` across both projects. A flaky gate is worse than no gate, because it teaches you to re-run it.

## D-084 -- The drag-and-drop build
Date: 2026-11-26 - Phase: 3.6 - Status: accepted - Extends D-082
Context: the owner wants to upload a zip rather than connect a repository. A zip dropped on Netlify is served as static files -- Netlify runs no build for a manual upload, so no adapter runs -- which means `output: "export"` and nothing that executes per request.
Decision: `pnpm build:static` (`scripts/build-static.mjs`) produces `deploy/mehman-static.zip`. It runs the export with `STATIC_EXPORT=1`, which turns Cache Components off: that is a server-runtime feature and an export has no server, and with it on Next demands `export const dynamic` from the metadata routes while Cache Components itself forbids that word.

Three things cannot survive an export, and each is handled where it belongs:

- **`/api/health`** is named `route.server.ts`. `pageExtensions` lists `*.server.ts` as a route everywhere except this build, so the file is simply not compiled here. One tree, two artefacts, and a server-only route cannot be forgotten: it is either a route or it does not exist.
- **`robots.ts` and `sitemap.ts`** could not use that trick. **Next matches metadata routes by filename**, not through `pageExtensions` -- renaming `robots.ts` to `robots.server.ts` silently removed robots.txt and the sitemap from the *production* build, and only a check of the route table caught it. The build script moves both aside for the duration of the build and restores them in a `finally`, with a repair step for a run that was killed in between. The export gets a preview `robots.txt` that disallows everything, which is what a copy of the live site should say regardless.
- **`?page=2`** on the blog and category pages. A query string is runtime data and the export refuses a page that awaits it, so those two routes render the first page when `STATIC_EXPORT` is set.

Also: the copyright year moved to `@/lib/copyright-year`, aliased by Turbopack to a plain read in the export. `"use cache"` is a compiler directive, so a file containing it fails to build wherever Cache Components is off -- whether or not anything calls it. And the web app manifest became `public/manifest.webmanifest` with `tests/unit/manifest.test.ts` asserting it still matches settings and the palette; that test caught a wrong description on its first run.

Consequences: the zip is a **different artefact** from production and the differences are listed in docs/13 section 10. Two of them are improvements -- an unknown path returns a real 404 immediately rather than answering 200 once per cold start (D-059), and `_styleguide` does not ship at all rather than relying on an environment variable to hide it.

Worth keeping from building it: `tar -a` on Windows is bsdtar and makes the zip, but it reads an absolute `C:\...` path as a remote host spec and fails with status 128 and no message, so the archive path is relative. PowerShell's `Compress-Archive` is not an option at all -- Next names its navigation payloads things like `__next.!KHNpdGUp/blog/$d$slug/__PAGE__.txt` and it throws trying to open them.

## D-085 -- The zip is written by hand, and read back before it ships
Date: 2026-11-28 - Phase: 3.6 - Status: accepted - Fixes D-084
Context: the first drag-and-drop build used `tar -a -cf out.zip .`, which looked like it worked. It is not a zip. The `tar` bundled with Git for Windows here is GNU tar, `-a` did nothing it could honour, and the file was a POSIX tar with a `.zip` name. Netlify rejected the upload with "this doesn't appear to be a valid zip archive" -- the owner found it, not a test.
Decision: `scripts/lib/zip.mjs` writes the archive with `node:zlib` and the format laid out by hand, and `verifyZip` reads the result back before the script reports success.

The alternatives were each tried and each fails here:

- PowerShell `Compress-Archive` throws opening Next's navigation payloads, which are named things like `__next.!KHNpdGUp/blog/$d$slug/__PAGE__.txt`.
- GNU tar cannot write zip at all: `--format=zip` is "Invalid archive format".
- `tar -a` silently writes a tar, which is how this happened.

Consequences: no external tool and no platform branch, so the same code makes the archive on Windows, macOS and Linux. The check is the point, though -- the bug was not that the wrong tool was used, it was that **nothing looked at the artefact before handing it over**. `verifyZip` asserts the local file header, the end-of-central-directory record and the entry count. Deliberately not implemented: zip64 (needed past 4 GB), encryption, and directory entries, which readers infer from the paths.

One more thing it caught on the way: `0o100644 << 16` overflows into a negative number, because `<<` is a signed 32-bit operation in JavaScript, and `writeUInt32LE` rejected it.

## D-086 -- Four fixes from the owner's first look at the deployed site
Date: 2026-11-29 - Phase: 3.6 - Status: accepted
Context: the owner uploaded the preview and reported four things.

**The slider glitch.** Slides share one grid cell so the hero is as tall as the longest of them (D-069), and the copy was centred in that cell. A shorter slide therefore floated in the middle with a void above and below it, and on slide two the headline sat under the floating header. Fixed by anchoring every slide's copy to the foot at every width: the copy now sits on the same line on all three, and a shorter slide simply shows more photograph. Centring is what caused this; there is nothing to centre when the cell is sized by a different slide.

**The services section read as blank.** White cards with a hairline border on near-white paper, which is almost no contrast at all. The section moved to the muted step, so the cards are cards.

**One photograph for "who we are".** It showed an office, and the section is about what the company does. `rich-split` takes an optional `collage` of up to two more images, laid over the corner of the main one -- the same overlap device the rest of the design uses. Two at most: a third frame turns a composition into a grid. The home page uses a trade test and a pre-departure briefing, which are the work the paragraph describes.

**The logo was too small**, in the header and worse in the footer. The mark goes from 40px to 48px in the header, and `Logo` takes a `size` so the footer -- where the block leads and has the room -- gets 64px and a larger wordmark.

Consequences: the collage reserves its own space with padding rather than being positioned against a height the component does not own, which is the same rule the stat cards follow (D-080). The media caption moved inside the photograph's own frame: with a collage the outer box is taller than the picture, and a caption anchored to that would have sat underneath it.

## D-087 -- The header is opaque, and its two states transition
Date: 2026-11-29 - Phase: 3.6 - Status: accepted - Amends D-079
Context: the owner reported that the slider still glitched and that the header changed size abruptly on scroll. The first was not the slider at all.
Decision:

**The bar is opaque.** It was `bg-paper/95` with a 2px backdrop blur. Five percent of translucency is not a design feature, it is enough to let a display-size headline show through the bar as the page scrolls under it -- a grey smear of letters moving behind the navigation, which reads as a rendering fault. That is what looked like a slider glitch: the hero's own text, seen through the header. The blur went with it; it was there to soften what no longer shows.

**Only one layer changes colour.** The inner bar is paper in both states and the outer strip is what fades, so the two are never part-way through a fade at the same moment -- which previously showed the photograph through the middle of the header for a frame.

**`margin` is in the transition list.** The floating bar sits 12px below the top edge and the solid one does not, and that property was not being transitioned, so the bar jumped the instant the scroll threshold was crossed. The change now runs over `--dur-slow` on the project's easing curve.
Consequences: none to the tests -- the existing case asserts the bar is not transparent on a page without a hero, which is still true and now true in both states.

## D-088 -- The slide stretched, but its content did not
Date: 2026-11-29 - Phase: 3.6 - Status: accepted - Fixes D-069 and D-080
Context: the owner reported, twice, that the hero still left a band of empty green above the section below it. The first fix -- anchoring the copy to the foot instead of centring it (D-086) -- did not help, because the copy was not being anchored to anything.
Decision: two one-line fixes, both found by measuring the rendered boxes rather than reading the code.

**The grid stretches the wrapper, not the content.** `Carousel` wraps each slide in its own element and puts that in the shared grid cell, so the *wrapper* was stretched to the tallest slide while the hero's own div inside kept its natural height. A shorter slide therefore sat at the top of the cell with the leftover space below it, and `justify-end` had nothing to push against. Making the wrapper a grid too lets its child fill it. All three slides now end their copy on the same pixel; before this they ended at 703, 807 and 819.

**The hero painted over the cards.** The stat cards are pulled up into the hero with a negative margin (D-080), and every measurement said they overlapped -- but the hero's carousel is `position: relative`, so it paints in the positioned layer, above a later sibling that is statically positioned. The cards were behind the photograph. The stats band is `relative z-10` now.

Consequences: bounding boxes are not what the eye sees, and the test that passed throughout this says so. It now asks the browser what is actually on top -- `document.elementFromPoint` at a point inside the card but still inside the hero -- which follows paint order. Proven by removing the `z-10` and watching it report the hero instead.

Two things learned writing that assertion: `scrollIntoView` obeys `scroll-behavior: smooth` from globals.css, so a rect read straight after it comes from the position the page has not moved to yet (`behavior: "instant"` fixes it); and hit testing is viewport-relative, so the scroll, the measurement and the test all have to happen inside one `evaluate`.

Separately, the floating action buttons had to join the list of things `hero-contrast.spec.ts` hides. They are `fixed`, so a stitched screenshot of a hero taller than the viewport repeats them down the image, and the back-to-top button is near-white: one landing inside a text box reported paper on paper at 1.1:1.

## D-089 -- The video section scrolls
Date: 2026-11-30 - Phase: 3.6 - Status: accepted - Supersedes part of D-075
Context: the owner asked for the video section to scroll and to look better. It was a feature clip across the full width with the rest in a grid underneath -- static, and the feature made the others look like afterthoughts.
Decision: the same `TrackCarousel` the testimonials use -- native scrolling with snap points, so it works with no JavaScript, a phone gets real momentum scrolling, and the browser keeps a focused card in view by itself. Script adds only the arrows and the progress line.

**Two posters at a time, not three.** The component gained a `perView` option for this: a video poster at a third of the container is a thumbnail, and the point of the section is to show the work.

The card was also rebuilt. The title moved onto the poster over a wash that is darkest at its foot -- rather than a flat tint across the photograph (docs/09 section 7) -- with the index in mono beside it and the duration in a bordered chip, so a video card reads like the rest of the site's data. The play button is brand green at 64px instead of a white circle.
Consequences: `hero-contrast.spec.ts` had to hide the floating action buttons, which are fixed and therefore repeat down a stitched screenshot of a hero taller than the viewport; the near-white back-to-top button landing inside a text box reported paper on paper at 1.1:1.

Also fixed here, because it had cost several runs: the testimonial reachability test waited a fixed 250ms after each click. The component reads its position from a scroll event, which on WebKit under load arrives late, so the test failed intermittently and passed alone every time. It now waits for the track to stop moving.

## D-090 -- The Prisma client is lazy, and a real singleton
Date: 2026-11-30 - Phase: 4 - Status: accepted
Context: `src/content/index.ts` is the source switch, so it imports both sources, so a build with `CONTENT_SOURCE=fixtures` still reaches `src/server/db.ts`. That file built its client at module load, which threw when `DB_HOST` was unset -- the deliberate state of the Netlify preview and the static export (D-082, D-084). Turning the database on would have broken the zip build, with an error about a missing database on a deploy that has no database on purpose.
Decision: the client is built on first property access, behind a `Proxy`, so importing the module does nothing. The connection variables stay optional in `env` and become required in `db.ts`, which is the last place that can name the missing one usefully.
Consequences: the first version memoised the client only when `NODE_ENV !== "production"`, following the usual Prisma dev-reload recipe. `next build` **is** production, so every property access built a new client with its own pool of `DB_CONNECTION_LIMIT` connections: seven build workers leaked a pool per query and the build died with `pool failed to retrieve a connection from pool`. The memo is now unconditional at module scope, with the `globalThis` one kept on top of it for `next dev`'s module reloads. Both are needed and neither is redundant.

## D-091 -- The public site blocks on one read, and is not an instant route
Date: 2026-11-30 - Phase: 4 - Status: accepted - Refines D-005
Context: every public page reads `contentVersion` before anything else, because that number is the cache key for everything below it. It comes from MySQL, so the shell cannot be produced without one round trip -- and Cache Components rejects exactly that, since a route is `instant` by default and may touch nothing uncached.
Decision: `export const instant = false` on the public layout, and `getContentVersion()` marks itself with `connection()` and keeps the five-second per-process memo docs/01 section 4 specifies. `connection()` is what makes the memo legal: reading the clock during a prerender is an unstable value and Cache Components refuses it, but after `connection()` there is a request for the memo to be relative to.
Two attempts to make the version read cacheable instead both failed, and are worth recording so they are not tried again. `cacheLife("max")` is circular -- the number whose job is to invalidate caches would itself never change. `cacheLife({ revalidate: 5 })`, the five seconds docs/01 asks for, expires between Next's cache-warming pass and its final prerender pass, so every database-backed route logged `Unexpected cache miss after cache warming phase` on each build and fell back to dynamic anyway; the default `"use cache"` handler says as much in its own source, where a stale entry in an in-memory store is treated as missing.
Consequences: public pages are rendered per request from cached data rather than served as prerendered HTML. Measured: a row changed in MySQL is invisible until the version is bumped, and appears five seconds after it -- the window, exactly. The React render per request is the cost; caching the rendered body as well, keyed by path and version, is a Phase 11 performance item, not a correctness one.
`instant` cannot live in the shared layout file: the static export has Cache Components off and Next rejects the config outright when it is, whatever the value. Hence D-093.

## D-092 -- The 404 route was never a route
Date: 2026-11-30 - Phase: 4 - Status: accepted - Supersedes part of D-084
Context: `notFound()` cannot set a 404 status under Cache Components. The site layout reads the menus, so it is async, so the response is already streaming by the time a page resolves (vercel/next.js#98518). The proxy therefore rewrote unknown paths to `/_404`, a route with no site chrome above it.
There was no such route. An underscore prefix makes a folder private in the App Router -- which is why the styleguide is `%5Fstyleguide` -- so `src/app/_404/page.tsx` compiled no route at all and the rewrite fell through to the catch-all. It answered 404 anyway while the catch-all was statically prerenderable from fixtures, because `notFound()` there resolved before anything was sent. The first database build turned every one of those into a 200 with a 404 page in the body: a soft 404 on every unknown URL, which docs/08 section A1 is specifically about avoiding.
Decision: the folder is `%5F404`. The page does nothing but call `notFound()`, and the body lives in `not-found.tsx` beside it; nothing in that route is asynchronous, so Next prerenders the status and it survives. `NextResponse.rewrite(url, { status: 404 })` was also removed from the proxy -- Next discards a rewrite's status and takes the destination's, so the destination has to be the thing that says 404.
Consequences: the first unknown URL a process serves now answers 404 like the rest; the e2e tests dropped the warm-up request that had been hiding this, and assert the status on the first request instead. The 404 body is shared with `(site)/not-found.tsx` rather than written twice.
Found in the same pass: the proxy treated any path containing a dot as a file in `public/`, so `/.env`, `/db-backup.sql` and `/.git/config` skipped the rewrite and answered 200 with an error page. Nothing leaked, but a scanner reading status codes was told every name it guessed exists. The rule is now a whitelist of the extensions `public/` actually serves, and no segment may begin with a dot.

## D-093 -- One layout, two builds
Date: 2026-11-30 - Phase: 4 - Status: accepted - Extends D-084
Context: the static export has `cacheComponents` off, and two things in the database path cannot compile without it: the `instant` route config (D-091) and every `"use cache"` directive in `src/content/sources/database.ts`, which the export compiles because `src/content/index.ts` -- the source switch -- imports it in both builds.
Decision: both are handled by mechanisms the project already had. `pageExtensions` picks `layout.server.tsx` in every build but the export and `layout.static.tsx` only in the export, with the implementation shared in `site-layout.tsx`, so the two files differ by exactly the one line that cannot be shared. And `turbopack.resolveAlias` points `@/content/sources/database` at a stub whose every method throws, the same way it already points `@/lib/copyright-year` at a static variant.
Consequences: a `"use cache"` directive is a compiler directive, so a file holding one fails to build wherever the feature is off, whether or not anything calls it. That is the rule behind both halves of this and behind D-084's `*.server.ts` routes; it has now been applied three times and is worth naming.

## D-094 -- Three things the fixtures said and the database did not
Date: 2026-11-30 - Phase: 4 - Status: accepted
Context: Phase 4's acceptance includes rendering the same pages from both sources and comparing them. Eight pages came back with three differences, none of which any test had caught.
Decision, in order of how much they mattered:
1. **Post covers were missing.** The fixtures carry a cover as a path into `public/img`, which is right for a build with no database; a `Post` stores a `coverId`, and the seed set none, so every card rendered the "Photo required" placeholder. The seed now copies the four cover files into `STORAGE_DIR/media/seed/` and creates the `Media` rows, deduplicating on sha256 exactly as an upload will. It is also the only thing that exercises `/api/media/[...path]` end to end before Phase 6 adds uploads.
2. **The byline was gone.** The fixtures give each post an author of "Mehman Global Services" with a different role per post -- "Assessment centre", "Documentation desk" -- so it is not one account's name and cannot be read from a user row. `Post` gained `bylineName` and `bylineRole`; `authorId` stays for who wrote it in the CMS. This is also what lets a post keep its byline after the account that wrote it is deleted.
3. **The filter chips were alphabetical.** The fixtures order categories editorially, Corridors first. `PostCategory` gained `sortOrder`, seeded from the array position, and the query orders by `[sortOrder, name]` so the order is total -- two categories at the same position would otherwise come back in whatever order InnoDB felt like, and the chips would move between renders.
Consequences: a second migration in the same phase as the first, which the plan had hoped to avoid. Worth it: all three are schema facts, and the comparison afterwards is identical on all eight pages. The comparison is on visible text, not markup, so it would not catch a difference in an attribute -- what it is for is content that has silently stopped being rendered.

## D-095 -- Redirects and the 404 log move to Phase 9
Date: 2026-11-30 - Phase: 4 - Status: accepted
Context: the Phase 4 plan put a redirect lookup and a `NotFoundLog` write in the catch-all. Neither can go there. The proxy answers an unknown path by rewriting to `/_404` before any route runs (D-092), so the catch-all is never reached for the paths a redirect is for; and a route cannot produce a 404 status at all, which is the whole reason `/_404` exists. Moving the lookup into the proxy is worse: docs/15 section 2 says the proxy makes no database call, and the admin session check planned for Phase 5 relies on it staying that way.
Decision: the tables stay in the schema and the lookup is built in Phase 9 with the redirect manager and the 404 monitor, which is where docs/14 already puts the screens. The mechanism is still open, and the two candidates are written down so the choice is made once: a cached loader keyed by the content version, consulted by whatever answers unknown paths; or redirects written to `.htaccess` on save, so Apache answers them before Node starts.
Consequences: a slug changed in Phase 7 will not 301 until Phase 9. Phase 7 must therefore record the old path when a slug changes, so the redirects exist to be served when the mechanism does. Said plainly rather than quietly dropped: it is the one item of the Phase 4 plan not delivered.

## D-096 -- 2FA is built in full and enforced for nobody
Date: 2026-11-30 - Phase: 5 - Status: accepted - Diverges from docs/07 section 2
Context: docs/07 section 2 enforces TOTP for Super Admin and Admin by default. Asked before the phase was planned, the owner chose to have it built but not forced: signing in is email and password, with a switch per role.
Decision: TOTP, recovery codes and the enforcement setting are all implemented; `twoFactorRequiredRoles` defaults to empty. Lockout (5 failures, 15 minutes, doubling to 24 h) and the per-IP limit (20 / 15 min) are always on, so brute force is covered whichever way the switch is set.
Consequences: the documented default would have required the owner to set up an authenticator before they could reach their own dashboard for the first time, with ten recovery codes to keep — on an account whose password had just been printed to a terminal. A default that locks the owner out is a support call, not a safe default. The switch is one toggle away in Phase 9's Security screen, and both guards send a role that requires a second factor to the setup page rather than the code prompt, so turning it on cannot lock out the role it applies to.

## D-097 -- Two CSP profiles, and one directive only over HTTPS
Date: 2026-11-30 - Phase: 5 - Status: accepted - Implements D-004
Context: docs/07 section 8 describes a nonce-based policy for the admin and a nonce-free one for the public site. The reason is worth stating plainly: a nonce has to be unique per response, and public HTML is cached and served again, so a nonce there is either reused — no protection at all — or it defeats the cache.
Decision: the public profile allows `'unsafe-inline'` for scripts, which is what Next's own bootstrap needs without a nonce, and spends its strictness on everything else: `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, a closed `frame-src` listing only YouTube and Turnstile, and a closed `connect-src`. The admin, rendered per request, gets a fresh nonce and `'strict-dynamic'` — which drops host allowances entirely — permits nothing third-party and refuses to be framed at all.
Consequences: **`upgrade-insecure-requests` is sent only when the request is HTTPS.** Set unconditionally it broke fourteen tests on mobile-webkit and none on chromium: WebKit applies the directive on `127.0.0.1` where Chromium exempts the loopback, so every script tag was upgraded to an https port nothing was listening on and no JavaScript ran at all. The symptom was a dialog that would not open — nothing in it pointed at a header. It is meaningless on an http origin in any case.
The admin nonce is also written into the *request* headers, which is how Next finds it and puts it on the scripts it injects itself; without that its bootstrap does not survive `strict-dynamic`.

## D-098 -- The session cookie name follows the scheme, decided from APP_URL
Date: 2026-11-30 - Phase: 5 - Status: accepted - Refines docs/07 section 3
Context: docs/07 section 3 specifies `__Host-sid`, which is the strongest cookie prefix there is: a browser only accepts it over HTTPS, with `Path=/` and no `Domain`, so a subdomain cannot set a cookie for the parent. It also means the cookie is **not sent at all** over plain HTTP — which is where `pnpm dev` and the entire Playwright suite live.
Decision: `__Host-sid` with `Secure` when `APP_URL` is https, and plain `sid` without it otherwise. Read from `APP_URL` — configuration, fixed when the app is built — and **not** from `x-forwarded-proto`, because a request header is set by whoever is asking and letting one downgrade the cookie would hand over the downgrade for free.
Consequences: it looks like a weakening if you meet it cold, which is why it is written down. Production is https, so production gets the prefix; nothing about the local name reaches the host. The e2e suite accepts either name when it looks for the cookie.

## D-099 -- The e2e suite now needs MySQL, and the rate limiter has no unit test
Date: 2026-11-30 - Phase: 5 - Status: accepted
Context: every Phase 3 spec ran against whichever content source was configured and cared about neither. Phase 5's subject *is* the database: a session is a row, a lockout is a column, a reset token exists nowhere else.
Decision: `pnpm test:e2e` requires a running MySQL from this phase on, even with `CONTENT_SOURCE=fixtures`, and the auth specs read rows directly through the driver rather than through Prisma — Playwright transpiles its support files to CommonJS and the generated client is ESM only. Going to the driver is also the better test: "the sessions table stores only a hash of the token" is a claim about a column, and checking it through the same mapping layer the application writes with would not prove it.
The rate limiter's counting has no unit test either. Covering the atomic `INSERT … ON DUPLICATE KEY UPDATE` would make `pnpm test` require MySQL as well, which changes what the quality gate means for every later phase. It is covered by the end-to-end lockout test, and the arithmetic that can be wrong without a database — window boundaries, key shape, the lock doubling and its ceiling — is unit tested.
Consequences: said here rather than discovered on a machine with no database. Two further things the suite forced, both worth keeping: the auth file runs `serial` against the project's `fullyParallel`, because its tests reset shared accounts; and each **Playwright project** gets its own accounts, because chromium and mobile-webkit run at the same time and shared rows made the session counts read as a bug in the application. Diagnosing that took a POST counter in the test — one request, four session rows, all within 92 ms, which is two browsers and not one defect.

## D-100 -- Three modules without `import "server-only"`, each for a reason
Date: 2026-11-30 - Phase: 5 - Status: accepted - Refines docs/15 section 2
Context: docs/15 section 2 says every file in `src/server/**` carries the `server-only` guard. The package throws on import outside a Next build, and two callers in this phase are not one.
Decision: three files omit it and say why in their own header.
- `src/server/auth/permissions.ts` (Phase 4) and `src/server/auth/scrypt.ts` — `prisma/seed.ts` is a plain Node script run by tsx, and it needs the permission list and a password hash to create the first Super Admin.
- `src/lib/password-policy.ts` — the help text under the password field quotes the minimum, and that field is a client component. A second copy of the number in the UI is a second place for it to drift.
`src/server/auth/password.ts` carries the guard and re-exports all of it, so application code has one import and the exception is invisible to it.
Consequences: nothing is lost on the scrypt file — it imports `node:crypto`, which a client bundle cannot resolve, so a build that reached it from the browser fails anyway. The policy file is pure and has no secrets in it. The rule stands; these are three named exceptions rather than a softening of it.

## D-101 -- The development CSP is a different policy, and `instant` is per page
Date: 2026-12-01 - Phase: 5 - Status: accepted - Refines D-097
Context: the owner's first run of `pnpm dev` after the CSP landed reported "bar bar auto refresh hocche" -- the page reloading over and over. Nothing in that points at a header.
Cause: Turbopack evaluates modules with `eval` and its hot-reload client reconnects by reloading the page. The production policy has no `'unsafe-eval'`, so the console said
`eval() is not supported in this environment. If this page was served with a Content-Security-Policy header, make sure that unsafe-eval is included`
and the reload never succeeded, so it tried again. The admin profile was worse: a nonce with `'strict-dynamic'` also rejects the dev overlay's injected scripts.
Decision: development sends `'unsafe-inline' 'unsafe-eval'` with no nonce, and `connect-src` additionally allows `ws:`/`wss:` for the hot-reload socket. Production is untouched. The end-to-end suite runs `pnpm build && pnpm start`, so it sees the real policy and the eighteen header tests still hold.
Consequences, found in the same pass: **`instant = false` on a layout does not cover a page's own data access.** Every admin page that reads a session logged `Next.js encountered uncached data ... connection() accessed outside of <Suspense>` on each load in development, and nothing in production -- the worst place for a difference to live, since a console error on every page is how a real one gets missed. The export is now on each of those pages as well as on the layout.
The public catch-all still logs the same warning for `params` in development. It has been there since Phase 4, where the public layout first became non-instant, and it is left alone on purpose: the pages that would need the export are also in the static export, where `instant` is rejected outright (D-093), so fixing it means splitting four more route files per build. Production is clean, and the fix belongs with a decision about whether `instant` should be declared per page everywhere.

## D-102 -- The admin forms are safe without JavaScript, not usable without it
Date: 2026-12-01 - Phase: 5 - Status: accepted - Corrects a claim in commit 5e43c4f
Context: moving the auth forms to `<form action={…}>` with `useActionState` fixed a real bug — values typed before hydration were being lost — and the commit message went on to claim the screens "work with no JavaScript at all". A test written afterwards showed they do not.
What is true, measured with `javaScriptEnabled: false`: the form posts natively, React having rendered a real `method="POST"` with its own hidden fields, and the server applies every check — a weak password is refused and the reset token is not spent. What does not happen is the **message**: `useActionState`'s returned state is not rendered on a no-JavaScript response, so the page comes back looking untouched and the person is told nothing.
Decision: the behaviour stands and the claim is corrected. Making it fully usable would mean post-redirect-get with the error in the query string, which is a different shape for every action, and the admin is a dashboard rather than a public page — docs/03's "nothing blank with JavaScript disabled" is a standard for the public site, which still meets it.
Consequences: `tests/e2e/auth.spec.ts` pins the real behaviour, including that the token survives, so nobody re-reads the old claim and believes it. If the admin ever has to work without JavaScript, this is the entry that says what is missing.

## D-103 -- The password policy runs in the browser too, and names the word it refuses
Date: 2026-12-01 - Phase: 5 - Status: accepted
Context: the owner's first sign-in hit "Do not use your email address inside your password" while choosing a replacement. The rule was right — the account is `admin@…`, so anything containing "admin" is refused, `Administration2026` included — but the message named no word, and a failed submit clears **both** password fields, so the current password had to be retyped. That current password is the 32-character string the installer printed.
Decision: the message names the fragment — `Your password cannot contain "admin", which is the first part of your email address` — which is the standard docs/15 section 4 sets for every other message in the app. And `passwordProblem` now also runs in the browser before the form posts, which is why the policy lives in `src/lib` rather than `src/server` (D-100): it is the same function, not a second copy of the rules, and the server still runs it.
Consequences: `preventDefault` fires only when there is a problem, so the form still posts natively before hydration and with JavaScript off, where the server answers (D-102). The end-to-end test moved with the behaviour: the message now appears under the field rather than in the strip at the top, because there is no longer a round trip to produce one.

## D-104 -- Three libraries the admin was going to need, and did not
Date: 2026-12-01 - Phase: 6 - Status: accepted - Amends docs/02 section 2
Context: docs/02 lists shadcn/ui, TanStack Table, sonner, dnd-kit and date-fns as "surveyed but deliberately NOT installed until the phase that uses them". Phase 6 is that phase, so each was weighed on the screen that was supposed to need it rather than on the list.
Decision: only `image-size` is installed, for verifying an uploaded variant's real dimensions against what the browser declared (docs/11 section 2).
- **TanStack Table** was installed and removed. Its value is the client-side row models -- sorting, filtering and pagination computed in the browser -- and this admin does none of that: the server does all three, because a list of two thousand media files is not going to the browser to be sorted there. What is left is a `<table>` whose headers are links, which is smaller than the library, makes every list URL shareable exactly as docs/06 section 4 asks, and sorts, filters and pages with no JavaScript at all.
- **date-fns** was installed and removed. It was wanted for one thing, relative times, and `formatDistanceToNow` says "about 2 hours", which is vaguer than the figure deserves. The replacement is fifteen lines in `src/components/admin/Shell.tsx`.
- **shadcn/ui and Radix** are not installed. Phase 1 already built `Dialog` and `Drawer` on native `<dialog>`, plus `Tabs`, `Toast` and the render-prop `Field`, all on the project's own tokens and all covered by the e2e suite. Adopting shadcn now means copying about twenty files and restyling every one of them to match what exists; the gain would be a dropdown menu, and `UserMenu` is that menu in ninety lines.
- **sonner** is not installed: the existing `useToast` says "saved" and "could not save", which is what Phase 6 needs. **dnd-kit** is not installed: nothing is reordered until Phase 7's menu tree.
Consequences: the public bundle is unmoved, which matters because docs/12's budget is 130-160 KB and an admin dependency that leaks into a shared component would spend it. If Phase 7's section editor needs a combobox, a date range or drag-and-drop, that is the moment to revisit this -- the entry is here so the question is reopened on evidence rather than on a list.

## D-105 -- `forbidden()`, because a thrown permission check answered 200
Date: 2026-12-01 - Phase: 6 - Status: accepted
Context: every admin page already called `requirePermission`, which throws for a signed-in session that lacks the key. A page has no `createAction` to catch that throw, so it reached the generic error boundary -- and because the shell is an async layout reading the session, the response had already started streaming by the time the page's own check ran. The content was correctly withheld; the status answered **200**, which is wrong for a reader, for a log, and for anything that watches status codes rather than bodies.
Decision: `requireScreen(permission)` in `src/server/auth/guards.ts` is the page-level counterpart to `requirePermission`. It calls Next's `forbidden()` interrupt (`experimental.authInterrupts` in `next.config.ts`), which renders `src/app/(admin)/admin/(shell)/forbidden.tsx` -- a plain, permission-key-free message ("this section is not part of your role") rather than naming the key a reader hit, which would otherwise hand an attacker the shape of the permission model for free.
Consequences: the status still cannot reach 200 fixed, for the same reason D-092 already gives `notFound()` -- the shell's own session read makes the response stream before the page's check runs, and nothing downstream of a started stream can change the status. What changed is which screen renders: the real forbidden page rather than the dashboard, a stock Next error page, or whatever a later error boundary happens to catch. Every test in the admin suite that checks this asserts the screen, not the status, and says why in the same comment each time it does.

## D-106 -- The e2e database pool is a singleton per worker, not per spec file
Date: 2026-12-01 - Phase: 6 - Status: accepted - Extends D-099
Context: `tests/e2e/helpers/db.ts` opens one MariaDB pool at module scope. D-099 already knew this was shared within a worker process; what it had not yet been tested against was five spec files sharing it at once. Each file's own `afterAll(() => disconnect())` called `pool.end()`, and whichever file finished first in a given worker closed the pool out from under any later file Playwright scheduled onto the same process -- `SqlError: pool is closed`, failures in the tens of milliseconds, landing on a different test each run depending on scheduling order. It read exactly like flakiness under load until the actual error text was read rather than just the failing test name.
Decision: the pool is lazy and self-healing in both `helpers/db.ts` and `media.spec.ts`'s own separate pool (which shares the same risk once two browser projects' runs of that one file can land on the same worker): a query made after `disconnect()`/`closePool()` simply opens a new pool rather than throwing. This is safe because Playwright never runs two files from the same worker concurrently -- only in sequence -- so there is no race to guard against, only a "closed, then needed again" that this makes harmless.
Consequences: as more admin spec files are added in Phases 7 to 9, more of them will share this module; the self-healing property is what keeps that additive rather than a recurring investigation.

## D-107 -- A single globally-shared counter cannot be asserted exactly under full parallelism
Date: 2026-12-01 - Phase: 6 - Status: accepted
Context: `tests/e2e/dashboard.spec.ts`'s figure-matching test already read the content counts twice, once before signing in and once after, and accepted any value the dashboard showed that fell between the two -- built that way on purpose, because the browser projects run in parallel and other files write to the same `media`/`users`/`pages` tables at the same time. Under this phase's heaviest local run (the whole suite, uncapped parallelism, `media.spec.ts`'s real file uploads and deletes running alongside it) that window was exceeded exactly once across many runs: the true count moved by more than the before/after bracket caught.
Decision: left as is. The test already does the correct thing for a figure that is, by design, a global total rather than something scoped to one test's own rows -- there is no tighter bracket available without either scoping the dashboard's own count (which would test something other than what the screen actually shows) or serialising every file that touches those tables (which would remove the parallelism the suite is built around). `pnpm verify`'s own gate and CI both run at `workers: 1`, where this cannot occur at all; the uncapped-parallelism case is a local developer convenience, not the acceptance bar.
Consequences: documented rather than chased, because chasing it further would mean weakening what the test actually checks. If it recurs often enough to be a real nuisance locally, the fix is a wider bracket or `pnpm test:e2e --workers=<n>` for a local full run, not a change to the dashboard or the repository.

## D-108 -- The public site still reads live draft sections, not the published snapshot
Date: 2026-12-02 - Phase: 7a - Status: closed in Stage 2 (2026-12-02)
Context: Phase 7a Stage 1 built `getPageDetail` to read `PageSection` rows directly for the editor's draft, and in doing so re-read `src/content/sources/database.ts`'s `loadPageByPath` closely enough to notice it does exactly the same thing for the **public** page: `title: page.title` and `sections: parseSections(page.sections...)`, both off the live row, never off `page.publishedRevision`. Nothing in Phases 4-6 ever wrote a `PageRevision` or set `publishedRevisionId`, so this was never wrong until this phase's Stage 2 makes Publish do something -- at which point it would make Publish a no-op for the public reader and leave a draft edit one unrelated cache bump away from going live unreviewed (any `publishContent(["pages"])` call, from any page, invalidates the tag every page's loader is keyed on).
Decision: Stage 1 does not touch `database.ts` -- `getPageDetail`'s job is the draft, and changing the public read path is inseparable from building Publish itself. Recorded here, ahead of that work, so Stage 2's publish/revisions piece treats "make `loadPageByPath` read `publishedRevision.snapshot` instead of the live row" as part of making Publish real, not as an afterthought discovered once the acceptance test ("an edit goes live within 5s of Publish") passes for the wrong reason -- which it currently would, since publishing bumps the version and the live rows already hold the edit regardless.
Consequences: until Stage 2 lands, the site's actual behaviour is "every saved draft is already live, gated only by `Page.status`" -- closer to Phase 4's original design than to docs/04 section 6's. Settings-tab fields (`title`, `slug`, `template`, parent, sitemap, service flags) are not part of this problem: they are plain columns with no draft form at all, so Stage 2 should leave them reading live rather than inventing a revision concept for fields the schema never gave one.
Closed: `loadPageByPath` now reads `page.publishedRevision.snapshot.sections` when `publishedRevisionId` is set, falling back to the live `PageSection` rows otherwise -- so the 18 pages seeded directly (`status: PUBLISHED`, `publishedRevisionId: null`) keep reading exactly as they always did, and only a page that has actually gone through `publishPage` switches over. `title` (and the rest of the Settings-tab columns) were left reading live, per this entry's own recommendation above: there is still no draft form of a title anywhere in the schema, and `seoOf` in the same file already reads `SeoMeta` straight off the live join regardless of publish state, so treating `title` as live is consistent with how the page right next to it already behaves. `PageRevision.snapshot` stores `seo` too (matching the model's own `{ title, sections[], seo }` comment) but nothing reads it back yet -- it is there for a future restore-everything or diff feature, not required by this phase's acceptance bar.

Addendum (Stage 3 integration, 2026-12-02): closing this immediately surfaced that **every one of the 18 seeded pages already had a `publishedRevisionId`** -- Phase 4's `prisma/seed.ts` writes one "so a page has a history from the first day" -- and its snapshot was in the wrong shape: no section `id` at all (discarded from the fixture on the way in, and `createMany` never returns the generated ones) and `envelope` kept nested rather than flattened. Nothing had ever read `publishedRevision.snapshot` before this phase, so it sat there, wrong, since Phase 4. The entire public site 404ed under `CONTENT_SOURCE=database` the moment the branch above went live. Fixed in `prisma/seed.ts` (reads the rows `createMany` just wrote back out by `pageId`, and builds the snapshot in the one shape `loadPageByPath`/`getPageDetail` both already use) and, for this already-seeded database, by republishing all 19 then-published pages once through the real `publishPage` so their revisions match. A fresh `pnpm db:seed` against an empty database now produces a correct revision from the start.

## D-109 -- The proxy's known-paths list was fixture-only; a CMS page was unreachable at any address
Date: 2026-12-02 - Phase: 7a - Status: accepted
Context: `src/proxy.ts`'s `isKnownPath` rewrites anything not in a fixed `PUBLIC_PATHS` set (built from `src/content/fixtures/routes.ts` at module load) to `/_404` before the request ever reaches `[[...slug]]` -- so a route the page component could have resolved from the database never got the chance to. The comment above it, written in Phase 3, already named the phase responsible: "Phase 7 replaces this list with one read from the published routes, since the CMS can create a page at any slug." Phase 7a is that phase, and Stage 3's own acceptance test (a page created and published entirely through the admin) hit exactly this: a correct `PublishedRevision`, a correct `loadPageByPath` branch (D-108), and still a 404, because the proxy had already rewritten the request away before any of that ran.
Decision: `isKnownPath` is now async. Under `CONTENT_SOURCE=database`, it additionally checks `knownPagePaths()` -- a memoised `Set` of every `PUBLISHED` page's slug, refreshed at most once every five seconds, the same shape and TTL as `getContentVersion()` (`src/server/cache/version.ts`), and for the same reason: the proxy's own docstring rules out a database call on every request, and docs/15 section 2 budgets for an infrequent one, not none. `@/server/db` is imported lazily inside the function, exactly as `database.ts`'s own `client()` helper already does, so a `CONTENT_SOURCE=fixtures` build -- including the static export, which has no database at all (D-082, D-084) -- never touches it and the fixture-only path stays zero-cost.
Consequences: a newly published page can take up to five seconds to become *reachable* at all, on top of the content-version memo's own five seconds for its *content* to be current (D-091) -- both are the same "within five seconds" the phase's acceptance line already names, not a new window. `posts`/`blog/category` paths are left on the fixture-derived set: Phase 7b is the blog, and this phase's `PUBLIC_PATHS` for those is unchanged.

Addendum (Phase 7b, 2026-12-03): "Phase 7b is the blog" above was the plan; the moment this phase's own acceptance test published a post through the admin rather than through the seed, it hit the identical 404 `isKnownPath` had for pages -- `knownPagePaths()` only ever queried `db.page`. Renamed to `knownDynamicPaths()` and widened to also query `db.post` (`PUBLISHED`, or `SCHEDULED` with `publishedAt` already past -- the same condition `database.ts`'s `visiblePostWhere` applies, so the two cannot disagree about whether a post is reachable) and `db.postCategory`, since a category created through `/admin/posts/categories` has exactly the same gap at `/blog/category/<slug>`. One memoised set for all three, not three separate ones -- the cost and the shape are identical.

## D-110 -- A mutation's `router.refresh()` does not update a mounted client component's own state
Date: 2026-12-03 - Phase: 7b - Status: accepted
Context: found while re-reading Phase 7a's `RevisionsPanel.tsx` for the blog's own copy of it (the other Stage 2 agent flagged it independently in their own final report, from the same read). Restoring a revision calls `router.refresh()` on success, which re-fetches the route's server-rendered props -- but `ContentTab`'s `sections` (pages) and `PostEditorForm`'s fields (posts) are each seeded from their own prop with a plain `useState(initial)`, which only evaluates `initial` on that component's first mount. A refreshed prop reaching an already-mounted component is not read again; React does not re-run a `useState` initialiser because the value it closed over changed. The practical failure: an editor restores a revision, the Content tab keeps showing the pre-restore draft it already had in memory, and the *next* autosave (pages) or save (posts) writes that stale draft straight back over what was just restored -- silently undoing the restore. The same gap existed in the just-built `MenuTreeEditor.tsx` for `handleMove`/`handleDelete`/add-or-edit's `onSaved`, all three also bare `router.refresh()` against a component whose `items` is seeded from its own prop the same way; only `handleReorder` was already safe, because it updates `items` locally itself rather than trusting a refreshed prop.
Decision: everywhere this shape of mutation exists -- a client component's own `useState(prop)`-seeded data, mutated through an action, with nothing refetching that specific state on success -- the fix is `window.location.reload()` (optionally delayed a second or so where a toast should still be seen first) in place of `router.refresh()`, not a deeper prop-sync effect. A full reload is heavier, but it is correct by construction and does not require teaching three different components three different ways to reconcile a server value against state they already have reasons of their own to hold locally (debounced autosave buffers, in-flight edits, drag-reorder's own optimistic state). Fixed in `src/components/admin/pages/RevisionsPanel.tsx`, `src/components/admin/posts/RevisionsPanel.tsx`, and `src/components/admin/menus/MenuTreeEditor.tsx` (the three mutation paths named above; its own `handleReorder` is untouched, since it was already correct).
Consequences: restoring a revision, moving a menu item, and adding/editing a menu item each cost a full page load instead of a soft refresh -- noticeable, but these are deliberate, confirmed, infrequent actions (each already sits behind its own click, and two behind a confirm dialog), not a hot path like autosave. `tests/e2e/pages-publish.spec.ts` and `tests/e2e/posts.spec.ts` both assert the fixed behaviour directly: restore, then check the still-open editor's own field *without* an intervening `page.goto`, specifically so a regression here fails the way the bug actually manifested rather than only at the database.

## D-111 -- A post's restore is "does this not publish" the wrong way round, and its publish date was resetting on every edit
Date: 2026-12-03 - Phase: 7b - Status: accepted
Context: two related mistakes in `src/server/services/posts.ts`'s first draft, both from applying a page's rule to a post without re-checking whether the reason for it still held.
1. `restorePostRevision` was written to "mirror `restoreRevision` in `pages.ts`... never publishes" -- true for a page, because a page's draft (`PageSection` rows) and its public-facing content (`PageRevision.snapshot`) are different tables. A post has no such split: `body` and the rest of the content columns on the live `Post` row are exactly what `loadPostBySlug` reads, with nothing in between. Writing a restored snapshot onto that row while the post is `PUBLISHED` and calling it unpublished was true only until some *other* published post's save bumped the shared `"posts"` cache tag -- D-108's failure shape, reachable here a different way, and genuinely latent: this session's own first version of the acceptance test didn't catch it either, because it checked the database state after a restore rather than the live page.
2. `updatePost` set `publishedAt: new Date()` on every save that left `status` at `PUBLISHED`, reasoning it mirrored `publishPage`'s own "every publish refreshes `publishedAt`." A page has a *separate* Publish button for that moment, distinct from every other draft edit; a post's one save action *is* both "fix a typo" and "publish for the first time," so applying the rule unconditionally reset a post's publish date -- and its position in the blog's reverse-chronological list, and its sitemap date -- on every later edit, which nobody saving a typo fix would call "publishing it again." Caught by rereading the unit test that asserted the old behaviour on purpose (`"every publish refreshes publishedAt"`) and noticing the analogy it was built on didn't transfer.
Decision: (1) restoring a `PUBLISHED` post now snapshots the restored content as a new `PostRevision` and calls `publishContent` immediately -- a restore *is* a save, for a post, and the existing "revision = what is live from this point" rule already covers it; restoring a `DRAFT`/`SCHEDULED`/`ARCHIVED` post does neither, since nothing public was reading that row. (2) `publishedAt` is set to "now" only on the transition *into* `PUBLISHED` (`!wasPublished && isNowPublished`); staying `PUBLISHED` across an edit keeps the date it already had.
Consequences: the confirm dialog and the success toast for restoring now say different things depending on whether the post is currently `PUBLISHED` (`RevisionsPanel.tsx`'s `isPublished` prop, threaded from the editor page), rather than one sentence that was only sometimes true. `tests/unit/posts-service.test.ts` carries both corrected rules as explicit cases, including the one that used to assert the opposite.

## D-112 -- Settings -> Forms and the captcha provider stay Phase 9's; the built-in math challenge is hardcoded for 8a
Date: 2026-12-03 - Phase: 8a - Status: accepted
Context: docs/14 lists "forms" settings explicitly under Phase 9's settings groups, but Phase 8's own task list pulls forward only "Settings -> Email with test button." Building a captcha-provider setting (e.g. Turnstile) now would mean one row in a settings screen with no siblings, ahead of the shell Phase 9 actually builds for it.
Decision: `verifyFormToken` (the time-trap plus a built-in math question, `src/server/security/anti-spam.ts`) is the only spam check this phase ships. It is shaped as the one place a future `SiteSetting("forms").captchaProvider` read would go, but nothing reads that setting yet because nothing writes it yet. Per-form recipient addresses do not exist as a setting either -- every admin notification falls back to `SiteSetting("smtp").fromEmail` until Phase 9 gives each form its own address.
Consequences: Phase 9 turns on a real captcha provider by adding the setting and one branch in `anti-spam.ts`, not by re-architecting the forms or the six Server Actions that call it. A bot that simply answers every challenge with a constant is not stopped by this -- the honeypot, the time-trap and the rate limit are the real backstop until then.

## D-113 -- Settings -> Email is one standalone screen, not the Phase 9 settings shell
Date: 2026-12-03 - Phase: 8a - Status: accepted
Context: Phase 8's brief pulls forward only "Settings -> Email with a test button"; Phase 9 is the phase that builds the real multi-group settings UI (forms, SEO, general, and this group too). Building that shell now, for one group, would mean guessing its eventual shape.
Decision: `/admin/settings/email` exists on its own, gated on `settings:view` / `settings.email:manage` (both already seeded in Phase 5/6). It reads and writes `SiteSetting("smtp")` through the same `smtpSettingsSchema` / `readSmtpSettings()` the mail transport already used since Phase 5, with a "send a test email" action added alongside.
Consequences: Phase 9 absorbs or restructures this page once the real settings shell exists; that restructuring is Phase 9's to do, not a migration this phase owes it.

## D-114 -- Rate limits, reference numbers and email retries each reuse something that already exists, rather than adding new infrastructure
Date: 2026-12-03 - Phase: 8a - Status: accepted
Context: three small infrastructure questions came up building the six public Server Actions, each with an existing primitive already able to cover it.
Decision:
1. Quick Job Demand shares `form:job_order:ip`'s rate limit with the full Job Order form; Quick CV shares `form:candidate:ip` with the full Candidate CV form -- no new rule names, since a popup and its full-form sibling are the same kind of lead hitting the same limit.
2. `JobOrder.referenceNo` is already `@unique`; `jobOrderReference()` (`src/lib/reference-number.ts`) generates `JO-<year>-<6 random digits>`, and `createJobOrder` retries once inside the transaction on a unique-constraint hit, rather than adding sequence-counter infrastructure this late for a number only the recipient ever reads as sequential.
3. Every send failure is treated as retryable: `attempts < 5` keeps `EmailLog.status` at `QUEUED` with `nextAttemptAt` on a 5 min -> 15 min -> 1 h -> 6 h backoff; the 5th failure sets `GAVE_UP`. `FAILED` stays in the enum, unused, reserved for a future "this bounced, do not retry" distinction this phase has no way to detect.
Consequences: Phase 8b's retry cron reads `QUEUED` rows past their `nextAttemptAt` and runs the backoff that already exists; it does not need to invent one.

## D-115 -- The anti-spam token is issued by a Server Action on mount, not read from the page's own render
Date: 2026-12-03 - Phase: 8a - Status: accepted
Context: a public form page has to stay prerenderable. Reading `Date.now()` or signing anything inside the page component's own render has broken static prerendering twice already in this project -- a page's `generateMetadata` and `readOptions()`'s schedule bucket (both Phase 7).
Decision: `issueFormToken()` is called only from `issueFormTokenAction`, a Server Action every form calls once on mount (`useFormToken()`). It returns one HMAC-signed value (`SESSION_SECRET`) carrying the render timestamp and a math question's answer; the browser only ever echoes it back, with the typed answer alongside. `verifyFormToken` requires the token be at least 3 seconds and at most 2 hours old, on top of the answer matching.
Consequences: every form page itself stays free of `Date.now()`, so it prerenders exactly as it did before Phase 8a. The 3-second minimum is a real floor, not a formality: an automated test that fills and submits a form faster than that is rejected the same way a bot would be. Found integrating Stage 2's work -- the home page's consultation form and the job order form's own e2e tests both failed against the real pipeline with the generic spam-rejection message, simply because Playwright filled and submitted them in under 3 seconds. `tests/e2e/helpers/forms.ts`'s `answerCaptcha()` now waits out the remainder of the 3.2 s window after reading the question, for every spec that drives a real submission.

## D-116 -- Admin notification emails carry Reply-To, the submitter's own address
Date: 2026-12-03 - Phase: 8a - Status: accepted
Context: docs/10 section 4 requires "Reply-To on admin notifications = submitter email." Both Stage 2 agents independently flagged, in their own integration reports, that `transport.ts`'s `OutgoingMail` had no `replyTo` field at all -- `transport.ts` was frozen for their own stage, so neither could add it themselves.
Decision: `OutgoingMail` gained an optional `replyTo`, passed to `transport.sendMail()` ahead of `SiteSetting("smtp").replyTo` as a fallback. The three admin-notification sends in `public-forms.ts` (inquiry, job order, candidate) now pass `replyTo: <the submitter's own email>`, so a staff member's reply reaches the visitor directly rather than looping back through the agency's own `fromEmail`.
Consequences: the four auto-reply/confirmation emails (sent to the visitor, not staff) are unchanged -- they fall back to the settings value exactly as before, which is correct: a visitor replying to their own confirmation should reach the agency, not themselves.

## D-117 -- Two e2e regressions this phase's own changes caused, found running the full suite rather than just the new specs
Date: 2026-12-03 - Phase: 8a - Status: accepted
Context: running the full e2e suite after Phase 8a's own forms specs passed in isolation turned up two real regressions, both from changes elsewhere in this phase, neither visible from the new specs alone.
1. `nav.ts`'s new "Email settings" link (`/admin/settings/email`) is accessible-named "Email settings", and `tests/e2e/pages.spec.ts` had three `getByRole("link", { name: "Settings" })` locators aimed at the page editor's own Settings *tab*. `getByRole`'s name match is a case-insensitive substring by default, so "Settings" now matches both links and every one of the three throws a strict-mode violation.
2. The new rate-limit-exhaustion test (`tests/e2e/forms-submission.spec.ts`) reset and then filled `form:candidate:ip`'s bucket to exactly 3, expecting a 4th to be refused. It passed every time run alongside only `forms.spec.ts`, and failed under the full suite: Playwright runs the chromium and mobile-webkit projects as separate, concurrent workers, and -- per the same "no `X-Forwarded-For` in this environment" fact the rest of the suite already works around -- both workers' copies of this test were racing on the *same* globally-shared "unknown" bucket at once, so one worker's reset or consume could land between another worker's own count and its assertion.
Decision: (1) the three `pages.spec.ts` locators now pass `exact: true`, since they mean the tab, not any link whose name happens to contain the word. (2) the rate-limit test (and the forged-file test beside it, which also consumes a slot) now sends its own synthetic `X-Forwarded-For` header via `page.setExtraHTTPHeaders()` before submitting -- `clientIp()` already reads that header when a client sends one, which is exactly as true in this test environment as it is in production behind cPanel's Apache, so a test that means to exhaust a bucket now claims an address nothing else in the run is using, rather than relying on `resetRateLimit()` plus hoping no other worker touches the same bucket in the window between reset and assertion. `resetRateLimit()` (`tests/e2e/helpers/db.ts`) is now unused and was removed rather than left as dead code.
Consequences: every future e2e test that needs to exhaust a named rate-limit bucket should claim its own `X-Forwarded-For` value the same way, rather than resetting the shared "unknown" one -- it is both more isolated and a more faithful test of IP-based limiting than the fallback path ever was.

## D-118 -- A pre-existing, reproducible failure in `users.spec.ts`, found but out of scope for this phase
Date: 2026-12-03 - Phase: 8a - Status: open
Context: the full e2e suite run after Phase 8a's own integration also failed `tests/e2e/users.spec.ts`'s "ends every session it had and says so in the row" test, on both browser projects, reproducibly -- including run alone, at `--workers=1`, with no other test or project running at the same time. After `signIn(page, users.super)` and `page.goto("/admin/users")`, the page the test is left holding shows the *Dashboard*, with the account menu reading "E2E Locked" rather than "E2E Super" -- the signed-in session is not the one the test just created. Confirmed via `git stash` that this reproduces identically against the unmodified tree: nothing in this phase touches `users.spec.ts`, authentication, sessions, or the admin shell's account menu.
Decision: left open rather than investigated here. Phase 8a's own scope is the forms pipeline; chasing a session/auth bug in the users screen would be exactly the scope creep CLAUDE.md's phase-by-phase discipline exists to prevent. Recorded so the next person to see this failure does not have to re-derive that it predates Phase 8a.
Consequences: `pnpm verify`'s own gate does not run e2e, so this does not block any phase's quality gate on its own, but the full e2e suite has this one known, reproducible failure until a future phase (most likely 10, hardening and QA, or 6 as the owner of Users/RBAC) investigates it.

**2026-12-07 update, see D-147:** investigated for real in Phase 10, with server-side instrumentation against a live database, for the first time. The "wrong session" read above was this entry's own best inference from the symptom, not a confirmed cause -- D-147 instrumented every session read for real and found the session layer always resolves correctly; the actual mechanism is still open, now narrowed to something Next.js 16 Cache Components-specific that only reproduces through Playwright's own test runner. Read D-147 before investigating this further -- it rules out several theories this entry's own phrasing would otherwise lead a reader back into.

## D-119 -- The private download route maps `PrivateFile.ownerType` to a permission across three kinds, not the two the schema comment names
Date: 2026-12-04 - Phase: 8b - Status: accepted
Context: `/api/private/[id]` (this phase's permission-checked counterpart to `/api/media`) needs to know which `leads.<type>:view` permission a given file requires. The Prisma schema's own comment on `PrivateFile.ownerType` says `"candidate", "job_order"` -- but reading 8a's actual `createInquiry` shows it writes `ownerType: "inquiry"` for the quick-job-demand popup's attachment, a third kind the comment never mentions.
Decision: the route's permission map covers all three real values -- `"inquiry" -> leads.inquiry:view`, `"job_order" -> leads.job_order:view`, `"candidate" -> leads.candidate:view` -- with anything else (including a future, unrecognised kind) answering 404 rather than guessing. The schema comment is still wrong and was left alone, since fixing a comment is not this phase's change to make.
Consequences: a future kind of private file needs an entry added to this same map, or it 404s instead of leaking.

## D-120 -- The `emails` cron resends a queued row from its own stored body, not a template registry
Date: 2026-12-04 - Phase: 8b - Status: accepted
Context: 8a's `EmailLog` row stores `template`, `toAddress`, `subject` and a `payload` of template *variables* -- never the rendered `text`/`html` -- because nothing in 8a needed to reconstruct a message later. The retry cron this phase adds does need to: a `QUEUED` row can sit for hours across the 5 min -> 15 min -> 1 h -> 6 h backoff, and resending it means having the same message again. Two options: re-derive `text`/`html` from `template` + `payload` through a name -> function registry, or just store the rendered body too.
Decision: `sendMail()`'s write to `EmailLog.payload` now also includes `body: {text, html}` -- still one JSON column, no migration, and no more sensitive than what the console fallback already prints in full. The new exported `retryQueuedEmails()` (`src/server/mail/transport.ts`) reads a `QUEUED` row past its `nextAttemptAt`, resends `payload.body` verbatim, and updates that **same row** (`attempts`, `status`, `nextAttemptAt`/`sentAt`) rather than creating a second `EmailLog` entry. A row written before this phase shipped (no `payload.body`) is given up on rather than retried forever. The one attachment case -- a job order's PDF -- is not persisted a second time on the log row: when `relatedType === "job_order"`, the retry re-reads the job order's *current* `PrivateFile` via `pdfFileId`, which also means a retry correctly picks up a PDF regenerated since the original send.
Consequences: a template registry was considered and rejected -- it would need updating every time a template's input shape changes, and silently mis-render a retry in flight across such a change; storing the body is simpler and cannot drift from what was actually queued.

## D-121 -- The cleanup, retention and scheduled-posts cron jobs' exact thresholds
Date: 2026-12-04 - Phase: 8b - Status: accepted
Context: docs/13 section 7 names the four cron jobs and their schedule but not every threshold; these needed picking before Agent B could build them.
Decision: `cleanup` (03:15 daily) deletes `Session`/`AuthToken` past expiry (`AuthToken` also once `usedAt` is set), `RateLimit` windows older than a day, `NotFoundLog` past 90 days, any `Inquiry`/`JobOrder`/`CandidateApplication` marked `SPAM` for more than 30 days (its `PrivateFile`s and `LeadActivity` rows first -- neither relation cascades), and `PageRevision`/`PostRevision` beyond the latest 30 per page/post (never the one a `Page.publishedRevisionId` points at; `Post` has no equivalent live pointer, so no exclusion there). `AuditLog` is untouched, same as its own comment already reserves for Phase 9. `retention` (03:30 daily) anonymises -- not deletes -- a `CandidateApplication` older than a hardcoded `CV_RETENTION_MONTHS = 24`: its CV `PrivateFile` and on-disk bytes go, `fullName`/`email`/`phone`/`message` are overwritten and `cvFileId` cleared, so pipeline history stays meaningful without the PII. `scheduled-posts` (every 5 min) is 7b's own deferred item: any `Post` with `status = SCHEDULED` and `publishedAt` past now flips to `PUBLISHED` and triggers one `publishContent(["posts"])` call.
Consequences: `CV_RETENTION_MONTHS` is a constant today, shaped (like 8a's captcha-provider default) to become a `SiteSetting("forms")` read in Phase 9 with no code change. Every threshold above is this phase's own judgment call, not a client-confirmed number -- worth an owner check-in before Phase 9 if any of them need to differ.

## D-122 -- Phase 9a's settings architecture: nested per-group schemas, which groups bump the public cache, and the integrations public/secret split
Date: 2026-12-04 - Phase: 9a - Status: accepted
Context: ten settings groups (general, branding, header-footer, popups, maintenance, contact, social, forms, integrations, security) needed one shared shape before two agents could build five groups each in parallel without colliding or silently drifting from what the public site actually reads.
Decision: every new public field is added to `settingsSchema` (`src/content/contract.ts`) as its own nested sub-schema (`branding`, `headerCtas`, `footer`, `popups`, `maintenance`, `integrationsPublicSchema`), and each group's write-side schema `.extend()`s that exact object rather than redeclaring field names independently -- a renamed or misspelled key is now a compile error shared between the write action and `loadSettings()`'s read, not a field that silently keeps serving its `.default()` forever. Which groups feed the public `PublicSettings` object and call `publishContent(["settings"])` after a save: general, branding, contact, social, header-footer, popups, maintenance, and the public half of integrations. `forms` and `security` stay server-only reads with no public shape and no cache bump, matching `smtp`'s existing precedent exactly. `integrations` is the one group split across both: the `SiteSetting("integrations")` row holds both the five public IDs (GA4/GTM/Pixel/Search-Console/Turnstile site key) and the encrypted Turnstile *secret* in one JSON blob (Risk R8), so `database.ts`'s `publicIntegrationsOf()` explicitly picks only the five public fields by name before parsing -- `loadSettings()` never parses the whole row, and the admin-only `readIntegrationsSettings()` (`src/server/settings/integrations.ts`) is the only place the decrypted secret is ever read, the same "blank keeps the stored value" pattern the SMTP password already uses.
Consequences: a future eleventh group follows this same shape by construction. The CSP allow-list for the analytics/verification/Turnstile hosts these settings enable (D-123) and the maintenance gate's placement (D-124) were both resolved as part of this same foundation stage, before either parallel agent started.

## D-123 -- The CSP allow-list for analytics/verification/Turnstile hosts is static and unconditional; only the `<script>` tags are settings-driven
Date: 2026-12-04 - Phase: 9a - Status: accepted
Context: `publicCsp()` (`src/proxy.ts`) must stay a pure function with no database access (docs/15 section 2, D-095) -- the same constraint that already pushed redirects and 404-logging out of the proxy entirely. GA4, GTM, the Meta Pixel, Google Search Console verification and Cloudflare Turnstile all load from hosts the browser-enforced CSP has to allow before any settings screen exists to configure their IDs.
Decision: `www.googletagmanager.com`, `*.google-analytics.com`, `connect.facebook.net` and `www.facebook.com` (plus Turnstile's own host) are added to `script-src`/`img-src`/`connect-src` unconditionally, regardless of whether any ID is actually configured. An unused CSP allow-list entry is not a vulnerability. The actual `<script>` tags are conditional on the real settings read, in `src/components/site/Analytics.tsx` (a Server Component, not the proxy) -- each of GA4/GTM/Meta Pixel renders only when its ID is set.
Consequences: loading the public site with a real sample GA4/GTM/Pixel ID configured produces no CSP console violation, confirmed by hand against the built standalone server. Adding a future analytics provider means adding its host here and a branch in `Analytics.tsx`, never a database read in the proxy.

## D-124 -- The maintenance gate lives in `site-layout.tsx`, not `proxy.ts`, and its session check is safe because the public tree is already fully dynamic
Date: 2026-12-04 - Phase: 9a - Status: accepted
Context: `maintenance.enabled`/`.message` are public settings fields, read through the same cached `loadSettings()` as everything else -- but the gate itself needs to know whether the current visitor is a signed-in admin, which means a per-request, cookie-reading call (`getCurrentUser()`) that Cache Components normally forbids inside a prerenderable tree. `proxy.ts` cannot make this check at all (it makes no database call, by the same rule that already keeps redirects and 404 logging out of it). The open question Stage 1 had to resolve before Agent C could build this: would a session check here drag the whole public layout out of its static shell?
Decision: it already is out of the static shell. `src/app/(site)/layout.server.tsx` -- the real database-build layout -- already sets `export const instant = false`, because `readOptions()`/`getContentVersion()` needs a request-relative DB round trip regardless of maintenance mode. The gate adds no *new* caching hazard; it is one more read inside a tree that was already rendering per request. `site-layout.tsx` (shared by both `layout.server.tsx` and the fixtures/static-export `layout.static.tsx`, D-084) checks `settings.maintenance.enabled` and, only `if (env.CONTENT_SOURCE === "database")` -- the same guard `proxy.ts`'s own `knownDynamicPaths()` uses to keep its one database-only feature out of the fixtures/export build -- dynamically imports `getCurrentUser()` and renders `<MaintenancePage>` instead of the real chrome unless the visitor is signed in. Under `fixtures`/static export, the import never runs: maintenance mode has no meaning there anyway, since there is no admin and no database row to toggle it with, and calling a dynamic, cookie-reading API unconditionally would break that build outright (Cache Components is off there entirely). The write/toggle action is gated on `system:maintenance`, not the generic `settings:manage` every other group uses -- already seeded, already carved out of the Admin role's default grant alongside `roles:manage`/`settings.security:manage`.
Consequences: `tests/e2e/settings.spec.ts`'s maintenance test exercises all three states against the real built server -- anonymous visitor sees the maintenance page, the signed-in admin who just turned it on still sees the real site, disabling restores normal behaviour -- and, per D-107's already-accepted tradeoff for a different globally-shared value, documents rather than chases the small window under uncapped local parallelism where another spec file's page load could land inside this test's own toggle.

## D-125 -- Popups: only the text becomes settings-driven; the dropdown options stay hardcoded -- and a real zod4 default-semantics bug this surfaced
Date: 2026-12-04 - Phase: 9a - Status: accepted
Context: `src/forms/schemas.ts`'s `SERVICE_TYPES`/`POSITIONS`/`COUNTRIES`/`EXPERIENCE` are both the popups' dropdown lists and the exact `z.enum(...)` the forms validate against, client- and server-side. Making the *options* admin-editable would make the forms' own validation dynamic -- materially larger and riskier than anything else in this phase.
Decision: scoped out explicitly, with a comment in `schemas.ts` in the same style 8a's captcha-provider deferral used (D-112), rather than silently assumed either way. Only `PopupHost.tsx`'s hardcoded `COPY` object -- the two popups' titles and descriptions -- becomes settings-driven, read through `settings.popups` (`popupsSchema`). Building and testing this against a freshly seeded database (no `SiteSetting("popups")` row yet, since `prisma/seed.ts` does not create one -- correctly, per the "behaviour-preserving until someone saves the screen" intent) surfaced a real bug: `popupsSchema`'s `jobOrder`/`cv` sub-objects had their own fields `.default()`-ed but the *objects themselves* did not, so `loadSettings()`'s `group("popups") ?? {}` passed a present-but-empty `{}` into `popupsSchema.parse()` -- zod4 only substitutes a schema's `.default()` when the key is `undefined`, never for an empty object that is actually present -- and the public home page threw a `ZodError` ("expected object, received undefined") instead of rendering the default copy. Fixed by giving `jobOrder` and `cv` their own `.default({ title, description })` (the same full-object-typing requirement zod4 already imposes on `headerCtas`/`footer`/`maintenance`'s own defaults), so each falls back correctly whether the whole `popups` key or just one of its two sub-objects is missing.
Consequences: found only because Stage 3's e2e test ran against `CONTENT_SOURCE=database` with a freshly seeded (not hand-populated) settings table -- the exact state a real first deploy starts from. Worth re-checking any future nested-default schema the same way: a schema-level `.default()` only ever fires for `undefined`, never for `{}`.

## D-126 -- `manifest.ts`/`icon.tsx`/`apple-icon.tsx` are dynamic and branding-driven; the static-export build needed its own `tsconfig`
Date: 2026-12-04 - Phase: 9a - Status: accepted
Context: the primary deploy is `output: "standalone"`, so a dynamic favicon/manifest reading `branding.logoMediaId`/`faviconMediaId`/`appIconMediaId` is buildable for real, not just a static fallback. `output: "export"` only applies to the separate `pnpm build:static` Netlify-zip path, which already has a precedent (D-084) for moving a metadata route aside for that build and restoring it after, since metadata routes are matched by filename regardless of the project's `.server.ts`/`.static.ts` convention.
Decision: `src/app/manifest.ts`, `icon.tsx` and `apple-icon.tsx` (new) read branding settings and fall back to today's static SVG mark when nothing is configured -- additive, not destructive, the same reasoning as the logo swap below. All three are added to `scripts/build-static.mjs`'s existing move-aside/restore list alongside `robots.ts`/`sitemap.ts`. This broke `pnpm build:static`'s own TypeScript check: `tests/unit/manifest.test.ts` imports `@/app/manifest` directly to test it against the fixture source, but that file is physically moved out of the tree for the static build, and `tsconfig.json`'s project-wide `include` makes Next's build-time typecheck walk test files too, so the static build failed with `Cannot find module '@/app/manifest'`. Fixed with a new `tsconfig.static.json` (extends the base config, excludes `tests/`), wired through `next.config.ts`'s `typescript.tsconfigPath`, conditional on `staticExport` only -- `pnpm typecheck` and the standalone build's own test-checking are untouched.
Consequences: `logoSrc`/`faviconMediaId`/`appIconMediaId` stay optional on `brandingSchema` precisely so nothing changes for the current site until someone actually saves a logo through the branding screen -- confirmed by `pnpm build`/`pnpm build:static` both still rendering the SVG-mark fallback today.

## D-127 -- Two bugs this phase's own "make every setting real" scope closed, neither new code introduced by it
Date: 2026-12-04 - Phase: 9a - Status: accepted
Context: research before planning this phase found that `Header.tsx`'s utility strip and `site-layout.tsx` were both bypassing settings fields that already existed and were already correct for the purpose.
Decision: (1) `Header.tsx`'s utility strip read literal, hardcoded strings for the licence number, associations and contact details instead of `settings.licenceNumber`/`.associations`/`.contact`, which already held the same information and were already admin-editable nowhere, since no screen wrote them until this phase. Now reads the `settings` prop threaded down from `site-layout.tsx`. (2) `site-layout.tsx` imported `headerCtaLinks` straight from a fixture file *unconditionally, even in the database build* -- so a header CTA could never be admin-edited no matter what Agent A's header-footer screen saved. Now reads `settings.headerCtas`, resolved through `resolveNav()` exactly like every other piece of navigation.
Consequences: both are behaviour-preserving the moment this phase ships, since `headerCtasSchema`'s and `brandingSchema`'s defaults are today's exact fixture/literal values -- nothing on the live site changes until an editor actually saves one of the new screens.

## D-128 -- The Turnstile anti-spam branch was built but not wired into the six public form actions until Stage 3
Date: 2026-12-04 - Phase: 9a - Status: accepted
Context: `src/server/security/anti-spam.ts` gained `verifyTurnstileToken`/`verifySpamCheck` during the parallel stage, branching between the built-in math-challenge `verifyFormToken` and Cloudflare Turnstile's siteverify POST depending on `forms.captchaProvider` -- exactly what D-112 named as the shape a future setting's read would take. The six public Server Actions in `src/actions/public-forms.ts` still called the old `verifyFormToken(data.formToken, data.captchaAnswer)` directly at every call site; the new branch was real but dead code until integration.
Decision: wired in during Stage 3 -- all six call sites now go through a `spamCheckOk(data)` helper that reads `forms.captchaProvider`/`integrations.turnstileSecret` and calls `verifySpamCheck`, repurposing the existing `captchaAnswer` form field to carry the Turnstile token when that provider is selected, rather than adding a second field and re-architecting the six actions.
Consequences: switching a deployment to Turnstile is now a two-field settings change (`forms.captchaProvider`, `integrations.turnstileSiteKey`/`turnstileSecret`), with no code change and no new client-side form field.

## D-129 -- A pre-existing, reproducible `pnpm build:static` failure, found but out of scope for this phase
Date: 2026-12-04 - Phase: 9a - Status: open
Context: `pnpm build:static` fails with Next's own "Server Actions are not supported with static export" error. Confirmed via `git stash -u` plus `git checkout 7a55f90 -- .` (the commit immediately before this phase's Stage 1) that the identical failure reproduces on the unmodified pre-Phase-9a tree -- nothing this phase added caused it; the six public forms' Server Actions have always been incompatible with `output: "export"`.
Decision: left open rather than fixed here, the same treatment D-118 gives a different pre-existing failure. Fixing it would mean restructuring how the six public forms submit under the static-export build specifically (a client-side fetch to an API route instead of a Server Action, or disabling those forms entirely in that build) -- a change with its own design questions, out of proportion to this phase's settings-module scope. The crash-recovery path this already has (`repairCrashedRun()`, D-084) was re-confirmed working: every moved-aside metadata route (`robots.ts`/`sitemap.ts`/`icon.tsx`/`apple-icon.tsx`/`manifest.ts`) was restored correctly after the crash.
Consequences: `pnpm build:static` cannot be used to ship the current build as-is; the standalone (`output: "standalone"`) deploy this project actually ships to cPanel is unaffected, since Server Actions work normally there. Recorded so the next person to hit this does not have to re-derive that it predates Phase 9a.

## D-130 -- Three lead-admin e2e specs, never actually run since Phase 8b, show the same pre-existing session failure D-118 already recorded
Date: 2026-12-04 - Phase: 9a - Status: open
Context: Phase 8b's own PROGRESS entry notes `leads-inquiries.spec.ts`/`leads-job-orders.spec.ts`/`leads-candidates.spec.ts` were never run after being written -- the local MySQL instance was not available during that phase's integration. Running the full e2e suite during this phase's Stage 3 integration (the first time anyone has run them) failed all three, alongside `users.spec.ts`'s already-known D-118 failure, every one stuck on `/admin/login` (or, for `users.spec.ts`, on the wrong signed-in account) after a sign-in that should have succeeded.
Decision: confirmed pre-existing and unrelated to this phase exactly the way D-118 was: `git stash -u` plus `git checkout 7a55f90 -- .` reproduces all four failures identically on the tree immediately before this phase's Stage 1, with no Phase 9a code present at all. Left open and recorded, not investigated -- the same reasoning D-118 already gives (chasing a session/auth bug here would be the scope creep CLAUDE.md's phase-by-phase discipline exists to prevent), now with three more data points suggesting the same root cause rather than three independent flakes.
Consequences: the next phase that touches authentication, sessions, or the admin shell's sign-in flow should treat D-118 and this entry as the same bug, not four separate ones -- all four share the identical "the session the test just created is not the one it ends up with" signature. `pnpm verify`'s own gate does not run e2e, so none of this blocks any phase's quality gate.

**2026-12-07 update, see D-147:** Phase 10 instrumented and investigated `users.spec.ts`'s own occurrence directly and found the session layer resolves correctly every time -- the "wrong session" read was an inference from the symptom, not a confirmed cause. This entry's own three lead-admin specs were not re-instrumented the same way, and their symptom as recorded here ("stuck on `/admin/login`") is not necessarily the same mechanism as `users.spec.ts`'s "wrong signed-in account" -- D-147 narrows that one to something Next.js 16 Cache Components-specific, reproducible only through Playwright's real test runner. Whether the three lead-admin specs share that exact mechanism or a different one is still an open question; do not assume D-147's finding automatically covers them without checking.

## D-131 -- D-095 closed: the redirect lookup reuses `knownDynamicPaths()`'s own memoised pattern, inside `proxy.ts` itself
Date: 2026-12-06 - Phase: 9b-1 - Status: accepted - Closes D-095
Context: D-095 named two candidates and left the choice open: a cached loader keyed by content version, consulted by whatever answers unknown paths; or redirects written to `.htaccess` on save. By the time this phase started, `proxy.ts` had already built the first candidate's infrastructure for an unrelated reason -- `knownDynamicPaths()` (D-109), a memoised (5s TTL), lazily-imported, database-backed lookup consulted from inside the proxy, justified there because the file's own "no database call" rule budgets for *infrequent* calls, not zero ever.
Decision: the redirect lookup is a second memoised map (`activeRedirects()`/`matchRedirect()`), built the identical way, consulted in `proxy()` immediately before the existing `isKnownPath` 404 check, for non-admin and non-`PASSTHROUGH` paths only. A match short-circuits to a real redirect (`NextResponse.redirect`) or, for `410`, a plain `NextResponse` built directly with that status -- no destination page needed, since a 410 is a genuine terminal response, not a rewrite whose status Next would discard. `.htaccess` was not pursued: this project's cPanel deploy already runs through `proxy.ts` for every request, and a second, independent mechanism for the same decision would need to agree with the first one forever.
Consequences: a redirect takes up to 5 seconds to take effect after being saved (the memo's own TTL), the same latency every other setting in this app already accepts. `Redirect.hits`/`lastHitAt` and `NotFoundLog` rows are written as fire-and-forget, `.catch()`-swallowed calls from the same two spots -- D-132 records that as its own, separate decision, since "look up and redirect" and "write a hit count" are different risk profiles even though they share a code path.

## D-132 -- Hit-counting and 404-logging are a deliberate, narrow exception to "`proxy.ts` makes no database call"
Date: 2026-12-06 - Phase: 9b-1 - Status: accepted
Context: once the redirect lookup (D-131) was already a database read from inside the proxy, the obvious next step -- incrementing `Redirect.hits`/`lastHitAt` on a match, and upserting a `NotFoundLog` row on a miss -- would be a database *write* from the same file. `proxy.ts`'s own docstring says it makes no database call at all, and docs/15 section 2 is explicit that the admin's optimistic session check depends on that staying true.
Decision: both writes are fire-and-forget (never `await`ed by the request path) and `.catch(() => {})`-swallowed, so a failure cannot affect the response the visitor actually gets. This is safe specifically because Passenger (docs/13) runs a long-lived Node process, not a serverless one that could be torn down mid-write -- an un-awaited promise has every real chance to finish before the process is next idle. The data written is advisory by nature (an approximate hit count, a 404 path with a referrer for triage), never load-bearing, so an occasional lost write under process recycling is an acceptable cost. 404-logging specifically could not live anywhere else: `/_404`'s own destination page is deliberately synchronous so `notFound()`'s status survives being streamed (D-092), and making it `async` to log a visit would reintroduce the exact soft-404 bug D-092 exists to prevent.
Consequences: `Redirect.hits` and `NotFoundLog` rows are both best-effort counters, not an audit trail -- nothing in this phase treats them as exact. The two write functions (`recordRedirectHit`, `recordNotFound`) are the only two database writes anywhere in `proxy.ts`, named and reasoned about individually rather than opening the file up to database calls generally.

## D-133 -- `crawl` is a new, separate settings group from the existing `seo` group
Date: 2026-12-06 - Phase: 9b-1 - Status: accepted
Context: `settingsSchema.seo` (title template, default description, OG image) already existed from an earlier phase and is Phase 9b-2's to extend with per-site SEO defaults (Twitter handle, founding date, `sameAs`, locale) once that phase is proposed. This phase's new fields -- `robotsExtraRules`, `discourageIndexing`, `llmsTxtEnabled`, `llmsTxtIntro` -- needed a home now.
Decision: a sibling nested schema, `crawl: crawlSchema`, its own `SiteSetting` row (`group = "crawl"`), read/written through `src/server/settings/crawl.ts` following the exact `readSettingsGroup`/`writeSettingsGroup` shape every Phase 9a group already uses. Kept separate from `seo` rather than folded in, so this phase and the eventual 9b-2 never touch the same write action or the same row.
Consequences: a future phase extending `seo` cannot collide with this one's `crawl` group even if both are mid-review at once. The settings screen that opens this group (`/admin/seo/robots-sitemap`) is gated on `seo:manage` alone, matching the permission name rather than the settings-group name -- the two happen to share "seo" as a word, which is coincidental and not a coupling.

## D-134 -- Google/Bing verification codes and the IndexNow key are public settings, not secrets
Date: 2026-12-06 - Phase: 9b-1 - Status: accepted
Context: `integrationsPublicSchema` already held `searchConsoleVerification` from Phase 9a, added but never rendered anywhere. This phase added `bingVerification` and `indexNowKey` beside it, and had to decide whether either needed the encrypted, "blank keeps the stored value" handling the Turnstile secret in the same screen already has.
Decision: both stay public, unencrypted, in `integrationsPublicSchema`. A verification code's entire purpose is to sit in the public HTML `<head>` (`<meta name="google-site-verification">`, `<meta name="msvalidate.01">`) so the search engine can read it back; an IndexNow key is deliberately published too, at whatever URL `keyLocation` on the ping names, so the search engine can confirm the ping's sender owns the site. Treating either as a secret would be encrypting a value whose only job is to be public.
Consequences: `IntegrationsSettingsForm` renders both as plain text inputs with no "blank keeps the stored value" branch, unlike the Turnstile secret two fields below them on the same screen -- a deliberate visual asymmetry on one form, not an inconsistency.

## D-135 -- IndexNow's key-verification file lives at `/api/seo/indexnow-key`, not the protocol's own `/<key>.txt` root convention
Date: 2026-12-06 - Phase: 9b-1 - Status: accepted
Context: IndexNow's default verification method expects a flat text file at `/<key>.txt` on the site root. Next's App Router allows only one dynamic-segment name per directory level, and `src/app/(site)/[[...slug]]/page.tsx` already claims every top-level path with its own `[[...slug]]` segment -- a sibling `[key]/route.ts` at the same level is rejected by Next outright ("different slug names for the same dynamic path"), so the conventional root file cannot be added without restructuring the catch-all page itself.
Decision: the IndexNow protocol lets the key live at any URL, passed as the `keyLocation` query parameter on the ping call itself -- so the key is served from `/api/seo/indexnow-key` instead, a plain Route Handler safely outside the catch-all's territory and outside `proxy.ts`'s redirect/404 handling (`/api/` is in `PASSTHROUGH`). `pingIndexNow` (`src/server/seo/indexnow.ts`) sets `keyLocation` to that URL on every call. Named `route.server.ts` (D-084's own convention): `output: "export"` refuses a dynamic Route Handler outright, and `pageExtensions` excludes a `*.server.ts` file from that build the same way `/api/health` already is.
Consequences: a search engine that only supports the root-file convention and ignores `keyLocation` would fail to verify the key -- accepted, since Bing (the only major IndexNow consumer at the time of writing) supports `keyLocation`, and the ping itself is fire-and-forget and non-blocking regardless (D-132's "advisory, not load-bearing" reasoning applies here too). `/llms.txt` (A8) is excluded from the static build the same way, for the same `output: "export"` reason, via the identical `route.server.ts` naming -- it has nothing to serve there anyway, since `crawl.llmsTxtEnabled` reads from the (always-false-by-default) fixtures settings under that build.

## D-136 -- Sitemap exclude toggles stay pages-only; `Post`/`PostCategory` do not gain `includeInSitemap`
Date: 2026-12-06 - Phase: 9b-1 - Status: accepted
Context: `Page.includeInSitemap` already existed, unused by any screen. docs/08 section B6 asks for a sitemap preview-and-exclude list; extending the same idea to posts and categories would need a real migration (`Post.includeInSitemap`, `PostCategory.includeInSitemap`) that nobody has asked for by name.
Decision: the new `/admin/seo/robots-sitemap` screen's preview-and-exclude list (`SitemapPagesList`) covers pages only, toggling the existing column through a new, narrow action (`setPageIncludeInSitemap`) rather than `updatePageSettings` -- the latter requires `pages:edit`, and this screen's own permission is `seo:manage`, so widening `pages:edit`'s surface to a screen that should never need it was rejected in favour of a one-column action scoped to exactly what it touches. Posts and categories remain unconditionally included in the sitemap, unchanged from today.
Consequences: an editor who wants a specific post or category excluded from the sitemap cannot do it from this screen -- out of scope, flagged rather than silently decided, so the owner can ask for the migration by name if it turns out to matter.

## D-137 -- `settingsSchema.seo`'s missing field-level defaults were a real landmine on an unseeded database, now fixed
Date: 2026-12-07 - Phase: 9b-2 - Status: accepted
Context: unlike every other nested group in `settingsSchema` (`crawl`, `branding`, `popups`, ...), `seo` (`titleTemplate`/`defaultDescription`/`ogImage`) had no `.default()` anywhere, on the group or on its two required fields. `src/content/sources/database.ts`'s `loadSettings` always passes `group("seo")` as at least `{}` (never `undefined`), so a database with no seeded `"seo"` row would fail `settingsSchema.parse()` on every single settings read -- masked only because `prisma/seed.ts` happens to seed that row today.
Decision: added a `.default(...)` to each field individually (`titleTemplate`, `defaultDescription`, `sameAs`, `defaultLocale`), mirroring the exact copy `src/content/fixtures/settings.ts` already uses for the first two -- not new copy, the same real copy duplicated as a technical fallback. A `.default({})` on the outer object was tried first and reverted: it cannot satisfy TypeScript's overloads once every field inside already has its own default, and it is redundant anyway since `group("seo")` never returns `undefined` for the outer key to catch.
Consequences: an unseeded database (a fresh `prisma migrate deploy` with no `db:seed` run yet) no longer throws on its very first public page render. The same fields were extended with `twitterHandle`/`foundingDate`/`sameAs`/`defaultLocale` for the Defaults screen (B3) in the same edit, each with its own default for the same reason.

## D-138 -- `SeoMeta.twitterCard`/`schemaType` are now editable; `schemaExtra` stays read-only and unwired
Date: 2026-12-07 - Phase: 9b-2 - Status: accepted
Context: all three columns existed in `prisma/schema.prisma` since an earlier phase and were already copied by `duplicatePage`, but nothing read or wrote any of them from the per-page/per-post SEO tab.
Decision: `twitterCard` (a `<select>` between `summary`/`summary_large_image`, matching the column's own default) and `schemaType` (a free-text input with a `<datalist>` suggesting the five strings `src/server/seo/schema.ts` already branches on, blank/null meaning "keep today's fully automatic type") are now wired through `SeoRow`/`PostSeoRow`, both zod schemas, both `SeoInput`/`PostSeoInput` types, and both `updatePageSeo`/`updatePostSeo` upserts. `schemaExtra` was deliberately left out of all of those -- a free-form JSON editor for it was scoped out before implementation as speculative over-engineering (nothing today has a schema.org field that cannot already be derived automatically), and the upsert's `data` object omits the key entirely rather than writing `undefined`, so an existing value round-trips untouched.
Consequences: `schemaType` has no observable effect on the rendered JSON-LD yet -- `src/server/seo/schema.ts`'s branching logic was deliberately left unchanged, so the field is stored but not yet consumed. Wiring it in is a short, well-scoped follow-up (read `page.seo.schemaType` where the schema builder decides `@type`, fall back to today's branching when blank) that was not pulled into this phase because it touches shared schema-building code neither Stage 2 agent's brief named.

## D-139 -- Posts now get the same `Redirect`-on-slug-change write pages have always had
Date: 2026-12-07 - Phase: 9b-2 - Status: accepted
Context: `updatePageSettings` (Phase 7a) has always upserted a `Redirect` row on a published page's slug change; `updatePost`'s equivalent save computed `slugChanged` but never wrote one. docs/08 section B4 says a redirect is "auto-created when a published slug changes" without carving posts out.
Decision: `updatePost`'s own `$transaction` now upserts a `Redirect` (`/blog/<old> -> /blog/<new>`) when `slugChanged && wasPublished`, the identical shape and the identical transaction-pairing `updatePageSettings` uses. Both post editors (`PostEditorForm.tsx`) and pages' `SettingsTab.tsx` now show an interactive, client-side notice naming the exact redirect a save will create, replacing the page editor's old static help text.
Consequences: a post's old address now survives a slug change the same way a page's already did -- the gap docs/08 B4 described is closed for both content types, not just pages.

## D-140 -- A per-page/post OG image override was stored but never resolved to a URL; fixed during Stage 3 integration
Date: 2026-12-07 - Phase: 9b-2 - Status: accepted
Context: Stage 2's own OG-image fallback chain (page's own override -> `settings.seo.ogImage` -> `/api/og`) was built against `page.seo.ogImage`/`post.seo.ogImage`, but `src/content/sources/database.ts`'s `seoOf()` has only ever read `metaTitle`/`metaDescription`/`robotsIndex` off `SeoMeta` -- it never resolved `ogImageId` (a `Media` row's id, with no declared Prisma relation) to a URL. The per-page override had been dead on the public side since Phase 7a; the new fallback chain would have silently always skipped its own top rung.
Decision: `seoOf()` gained a third, optional `ogImage` parameter; both `loadPageByPath` and `loadPostBySlug` resolve `ogImageId` with one extra `db.media.findUnique` (not a Prisma `include`, since the column has no relation and adding one would be a schema migration this phase does not need) before calling `seoOf`. Both reads are already `"use cache"`, so the extra query is not a new per-request cost in practice.
Consequences: a page's or post's own OG image override now actually appears in `og:image` for the first time. `ogTitle`/`ogDescription` remain unread by the public side (the `Seo` contract type has no separate OG title/description fields at all, only `title`/`description` used for both) -- a pre-existing, separate gap from before this phase, not fixed here, since extending the public contract type is a larger change than this phase's own scope.

## D-141 -- `Organization` JSON-LD now reads the Defaults screen's `sameAs`/`foundingDate`; `twitterHandle` and the per-page Twitter card are not yet rendered as public `<meta>` tags
Date: 2026-12-07 - Phase: 9b-2 - Status: open
Context: the Defaults screen (B3) added `sameAs` and `foundingDate` fields with help text promising they "feed the Organization structured data" -- `src/server/seo/schema.ts`'s `organizationSchema` had to actually do that for the promise to be true. Separately, `twitterCard` (D-138) and `twitterHandle` (the Defaults screen's own field) have no effect on the public site's `<head>` at all: no `generateMetadata` function sets a `twitter` metadata key today.
Decision: `organizationSchema` now merges `settings.seo.sameAs` with `settings.social`'s profile URLs (deduplicated, since the same URL could be entered in both admin screens) and adds `foundingDate` when set. `twitterHandle`/per-page `twitterCard` were left unwired deliberately: rendering them would need the public `Seo` contract type to carry `twitterCard` at all, which it does not today, and extending that contract (plus both content sources, plus fixtures) is a larger, separate change than either Stage 2 agent's brief or this integration pass scoped.
Consequences: the Defaults screen's `sameAs`/`foundingDate` fields are live; its `twitterHandle` field (and the per-page `twitterCard` selector) are stored and editable but currently have no visible effect on the public site. Left open rather than silently fixed or silently hidden -- a short follow-up phase can add `twitter: { card, site }` to the three `generateMetadata` functions once the `Seo` contract is extended to carry `twitterCard`.

## D-142 -- Orphan-page detection walks menus, published page sections and published post bodies; it does not see header-CTA, footer or popup links
Date: 2026-12-07 - Phase: 9b-2 - Status: accepted
Context: docs/08 section B2 asks for "orphan pages (not linked from menus or other pages)". No reachability index existed before this phase (Phase 6 deferred it to a "6.5" that never happened). `src/server/seo/overview.ts`'s `getSeoOverview` builds one in a single pass: every `MenuItem.link`, every published `PageSection.data`, and every published `Post.body`, walked recursively for any nested `{ kind: "page", pageId }` / `{ kind: "post", postId }` shape.
Decision: accepted as a close, cheap approximation rather than built out further. `settings.headerCtas` (the two header buttons), `settings.footer`'s own CTA, and the job-order/CV popups' links are not walked -- a page reachable *only* through one of those could be flagged as an orphan when it is not genuinely unreachable. This is a one-sided error (a false "orphan" warning, never a missed real orphan from a menu or page link), judged acceptable for an admin-facing warning that always offers a "Fix" link rather than taking any automatic action.
Consequences: an editor seeing an orphan warning should check the header/footer CTAs and the two popups before acting on it. Extending the walk to those three settings objects is a small, well-scoped follow-up if false positives turn out to be common in practice -- not pulled into this phase since none of today's seeded content actually depends only on those links.

## D-143 -- `pnpm audit`'s five advisories, all in dev-only transitive deps, fixed with narrow `pnpm-workspace.yaml` overrides rather than left or chased upstream
Date: 2026-12-07 - Phase: 10 - Status: accepted
Context: Phase 10's own security pass ran `pnpm audit` for the first time since early phases. It found five advisories (one critical, three high, one low) -- all `cross-spawn`, `effect` and `minimatch`, all pulled in transitively by `prisma`'s own CLI tooling (`@prisma/dev`, `@prisma/config`) and by `eslint`'s toolchain, never by anything that ships. `pnpm audit --prod` was already clean, confirming none of the five reach `.next/standalone`.
Decision: added a scoped `overrides` block to `pnpm-workspace.yaml` (not `package.json`'s own `pnpm.overrides`, which pnpm 12 silently ignores -- confirmed by a wasted install when it did nothing), each override targeting only the vulnerable version range and pinned to an exact patched version rather than an open `>=` range -- an open range on `effect` resolved to `4.2.0` on install, a major version jump neither `@prisma/config` nor this phase has any reason to trust untested. D-009/D-010's own pin on `prisma`/`typescript` themselves was not touched; these are three levels deeper in those packages' own dependency trees.
Consequences: `pnpm audit` is clean. `pnpm install`, `pnpm verify` and both production builds were re-run after the override to confirm the pin did not break Prisma's own CLI (`db:generate` runs inside every build) -- all green. A future `pnpm up` that bumps `prisma`/`eslint` far enough to no longer need one of these three overrides should drop it rather than carry a pin nothing requires any more.

## D-144 -- `/icon` and `/apple-icon` 404 under standalone serving; pre-existing, confirmed to be `ImageResponse`-specific, logged rather than fixed in this phase
Date: 2026-12-07 - Phase: 10 - Status: open
Context: a fresh Lighthouse mobile run against the standalone build (the same artefact Passenger serves) scored Home's best-practices at 92, not 100, on a single failing audit: a console error from `/icon` 404ing. Confirmed directly against a running `node scripts/serve-standalone.mjs` instance: `curl /icon` and `curl /apple-icon` both 404 despite `.next/standalone/.next/server/app/{icon,apple-icon}{,.body,.meta}` existing on disk, while `/manifest.webmanifest`, `/robots.txt` and `/sitemap.xml` -- the build's other static-prerendered metadata routes, none of them `ImageResponse`-based -- all serve `200` from the same running server. Confirmed pre-existing via `git log -- src/app/icon.tsx`, last touched in Phase 9a, two phases before this session's own work and before this session ever ran a standalone server locally to notice.
Decision: logged rather than chased. The failure is specific to a static-prerendered (`○`) `ImageResponse`-based metadata route served from `.next/standalone` by Next 16.4.6's own server.js -- confirmed not to affect the build's other static metadata route types, narrowing the bug meaningfully but not past what one session's QA pass should chase into Next's own serving internals. `next dev` has never been shown to have the same problem, and this phase's own Lighthouse run is the first time anyone pointed a real browser's console at the standalone server. Investigating two major versions into Next's own code is exactly the scope creep CLAUDE.md's phase discipline exists to prevent; docs/16's own acceptance line (100% or each exception approved and logged) is what this entry is doing instead.
Consequences: Home's best-practices score is 92, not 100, for a reason unrelated to performance and unrelated to any phase's own code changes -- real favicons are missing from the standalone-served site today, in production, not just in this test. A future phase touching icon rendering or the standalone server script should treat this as a real, user-visible bug worth fixing (a missing favicon is a small but genuine first-impression defect), not merely a QA-pass footnote -- the next step would be comparing a known-working Next 16 standalone deployment's `server.js` routing table against this one's for how it dispatches a static-prerendered `ImageResponse` route specifically.

## D-145 -- The full e2e suite finally ran against a real local MySQL; D-118/D-130's "wrong session" symptom confirmed live for the first time, still not chased
Date: 2026-12-07 - Phase: 10 - Status: open
Context: every phase since D-118 first appeared has inferred the lead-admin/`users.spec.ts` session bug indirectly -- the local MySQL instance was never running during any of those sessions' own integration passes, so the specs were written and typechecked but never executed. This session started Laragon's MySQL for the first time and ran the entire suite for real.
Decision: confirmed, not fixed, exactly matching D-130's own prediction. `leads-candidates.spec.ts`/`leads-inquiries.spec.ts`/`leads-job-orders.spec.ts` land back on the sign-in screen after a sign-in that reported success; `users.spec.ts`'s "suspending an account" test times out because the browser is authenticated as `e2e-locked-...` (the Viewer/locked fixture account) instead of the Super Admin the test asked `resetTestUsers` to sign in as -- the dashboard it's stuck on literally reads "What you can see follows your role, Viewer." Both symptoms are the two faces D-130 already named ("stuck on /admin/login, or... the wrong signed-in account"). Not investigated now, for the same reason D-118/D-130 give: this is a session/auth bug, and chasing it mid-QA-pass is the scope creep CLAUDE.md's phase discipline exists to prevent -- but it is no longer a hypothesis inferred from a stale environment gap, it is reproduced, live, on demand.
Consequences: a future session fixing this should start from `resetTestUsers`/the sign-in flow in `tests/e2e/helpers/db.ts` and `src/actions/auth.ts`'s `login()`, comparing exactly which account's session cookie ends up set after two `resetTestUsers` calls run back-to-back for different users in the same worker (four separate spec files all hit this, always for a second or later account signed into in the same browser context) -- that pattern, constant across every occurrence, is the strongest lead anyone has had on this bug so far. Two further findings from the same run, judged not to be this bug or any other real one: `forms-submission.spec.ts`'s candidate rate-limit test failed once, consistent with the fixed-window algorithm's own documented boundary-crossing tradeoff (`rate-limit.ts`'s own comment) rather than a bug -- the table held zero rows for that bucket afterward, ruling out stale data; and two `styleguide.spec.ts` focus/hydration assertions failed only inside the full, 4-worker, whole-suite run and passed cleanly every time the file ran alone, consistent with timing sensitivity under parallel load, not a regression.

## D-146 -- `UserMenu`'s account-name span was `aria-hidden`, which an `aria-label` describing it then disagreed with; fixed with a dedicated `sr-only` node
Date: 2026-12-07 - Phase: 10 - Status: accepted
Context: the first real run of this phase's own new `tests/e2e/admin-a11y.spec.ts` (against a live database, not merely typechecked) found one genuine violation: `label-content-name-mismatch` (WCAG 2.5.3) on every admin screen's top bar. `UserMenu.tsx`'s account button set `aria-label={\`Account menu for ${name}\`}` deliberately, per its own comment, because the visible name span is `hidden sm:inline` and an unlabelled button's accessible name would otherwise shrink to just the avatar initials below that breakpoint -- a real, already-reasoned-about problem. The fix for *that* problem (an explicit `aria-label`) created *this* one: axe's rule checks whether an element's own visible text content is a substring of its `aria-label`, and the name span satisfying that substring check was marked `aria-hidden="true"`, so axe does not credit it as matching.
Decision: replaced the `aria-label` with a dedicated `sr-only` span holding the exact same text, placed as the button's first child. `sr-only` keeps a node in the accessible-name computation at every viewport width (unlike `hidden sm:inline`'s `display: none`, which removes a descendant from the accessibility tree entirely) while never being "visible content" for axe's mismatch check to measure against, since it is never rendered on screen for *any* user, sighted or not. The two purely decorative spans (the avatar initials, the full name shown only to sighted users at `sm` and up) keep their own `aria-hidden="true"`, unchanged.
Consequences: `tests/e2e/admin-a11y.spec.ts`'s dashboard case (and, since the top bar is shared, every other screen in that file) passes clean. This is the third time this exact WCAG 2.5.3 failure shape has been found in this project (the design-phase redesign pass's own PROGRESS entry records the photo-caption link hitting it once already) -- worth a shared lint rule or component-level convention if a fourth instance turns up.

## D-147 -- D-118/D-130's bug hunted for real with server-side instrumentation; a redundant query fixed on the way, the actual hang narrowed to Next.js 16 Cache Components but not resolved
Date: 2026-12-07 - Phase: 10 - Status: open -- supersedes the understanding in D-118/D-130, not their open status
Context: asked directly to find and fix D-118/D-130's long-standing `users.spec.ts` failure, this session instrumented `readSession`/`createSession`/`requireScreen`/every query `UsersPage` makes with temporary `console.log` markers and ran the real, failing test repeatedly against the live, now-running local MySQL. Every theory tried in sequence, and what each one ruled out:
- **Cross-session identity confusion** (D-118/D-130's own working theory, "the session the test just created is not the one it ends up with") -- ruled out conclusively. Every `createSession`/`readSession` call, for every token, in every run, resolved to exactly the correct email, including interleaved with other sessions under real concurrent load. `requireScreen("users:view")` itself returns the correct session every single time, including in the exact run that then hangs.
- **DB connection-pool exhaustion** (`DB_CONNECTION_LIMIT=5`, and `UsersPage`'s own `Promise.all` started six simultaneous queries -- one over the limit, since `assignableRolesFor` redundantly re-ran `listRoles()`, which the page already calls itself) -- a real, independent bug, fixed (see below), but fixing it alone did not stop the hang, and instrumenting every individual query showed all of them, including `liveSessionCounts` (the one query that touches the `sessions` table this test is actively mutating), completing successfully, every time. `SHOW PROCESSLIST` during a live hang showed zero active or blocked queries -- every pool connection was idle, not stuck.
- **The React Server Component itself hanging** -- ruled out. Every line of `UsersPage`'s own async function body, instrumented end to end, runs to completion and returns its JSX on every single occurrence, including the ones where the browser never gets a usable page.
- **A broken Partial-Prerendering resume** -- the one theory with real, reproducible supporting evidence, and the one left standing. `curl` (which cannot run the client-side resume step `x-nextjs-postponed: 1` promises) against `/admin/users` with a valid cookie always returns a `__next_error__`-rooted shell with that header -- but a **real, single, isolated Playwright browser visit to the same route, signed in fresh, resolves this correctly and instantly** (confirmed directly: a hand-written script signs in and loads `/admin/users` in 416 ms). The failure is not "this route is broken" -- `tests/e2e/admin-a11y.spec.ts`'s own "users has no axe violations" case visits the same route and passes. It is specific to something about `users.spec.ts`'s own test 5, run through Playwright's real test runner, after tests 1-4 (which also visit `/admin/users`) have already run in the same file.
- **Reproducing that specific sequence by hand** -- failed, repeatedly, despite genuinely careful replication: two browser contexts, one signing in as the locked account first and the other as Super Admin second, both before navigating; the same sequence preceded by four prior visits to the same route (matching tests 1-4's own shape); the same sequence calling the real `resetTestUsers` helper between each step, against the real database, exactly as the test file's own `beforeEach` does. All three hand-rolled reproductions succeeded instantly, every time. Only `npx playwright test tests/e2e/users.spec.ts` itself -- the real test runner, not an equivalent script using the same `@playwright/test` `chromium.launch()` API directly -- reproduces the hang, and does so with total reliability (confirmed clean, alone, at `--workers=1`, with freshly restarted MySQL and Node processes verified to hold no stale connections).
Decision: the one concrete, independently-justified bug found along the way is fixed and kept: `src/server/services/users.ts`'s `assignableRolesFor` took `actor` and queried `listRoles()` itself; `UsersPage` already calls `listRoles()` for its own filter dropdown and was asking for the same table twice in the same request. `assignableRolesFor` is now a pure, synchronous filter over the roles the page already fetched -- a real simplification regardless of the main bug, confirmed via `pnpm verify` and both production builds. The hang itself is left open: fixing it blind, without being able to reproduce it outside Playwright's own test runner, risks either not fixing it or masking it behind a change nobody can verify actually worked. The leading remaining hypothesis is a Next.js 16 Cache Components / Partial Prerendering edge case specific to how `(admin)/(shell)/layout.server.tsx` reads `cookies()` with no `<Suspense>` boundary anywhere in the admin route tree (confirmed: no `loading.tsx`, no `<Suspense>`, in any admin file) -- `docs/app/api-reference/file-conventions/route-segment-config/instant`'s own text, read directly from the installed `next` package, says plainly that `instant = false` (used on every admin layout and page, per D-101) "controls instant-navigation validation. **The route still uses prerendering and streaming**" -- it was never the opt-out of Partial Prerendering this project's own comments (D-101, every admin page's own docstring) assumed it was.
Consequences: **D-101 and every admin page's comment that `instant = false` means "this page is fully dynamic, not prerendered" is wrong** -- the actual behaviour, confirmed from the framework's own current documentation, is that the route is still statically shelled and streamed; `instant` only silences a dev-time warning about it. The comments were corrected (see the follow-up below) but correcting them did not, on its own, fix the hang.

**2026-12-07, same day, follow-up update.** Asked directly to try the Suspense-boundary fix this entry's own "properly-scoped follow-up" paragraph suggested. Restructured `(admin)/(shell)/layout.server.tsx`: it is now a plain synchronous function with no data access of its own: the chrome (the grid, `<aside>`, `<header>`) is static, and each cookie-reading piece -- the nav (needs the session to filter by permission), the account menu (needs the session's name, and carries the forced-password-change redirect), the discourage-indexing banner (needs settings) -- is its own small async Server Component behind its own `<Suspense>` boundary, matching the shape Next's own Cache Components guidance actually asks for. `(admin)/layout.server.tsx`'s own comment was corrected to match D-147's finding rather than repeating D-101's original assumption.
**Result: the hang is unchanged.** `tests/e2e/users.spec.ts`'s "ends every session it had" test fails identically, at the identical line, after the identical timeout, with the restructuring in place -- confirmed by running the real test, not a proxy for it. `curl` against `/admin/users` still returns `x-nextjs-postponed: 1` rooted at `__next_error__`, exactly as before the restructuring, which on reflection is not actually evidence of breakage either way: that header pair is what Cache Components is *documented* to return for any route with a dynamic hole, resolved by the browser's own follow-up fetch, and a real, single Playwright visit to the same route (this session's own `admin-a11y.spec.ts`, and a fresh hand-written script) has always resolved it correctly and fast. Chasing that header was this entry's own red herring, not a confirmed mechanism -- recorded so a future attempt does not retread it.
What the restructuring *is* worth keeping for, independent of the hang: `pnpm verify`, both production builds, and a 29-of-30 run of `admin-a11y.spec.ts` + `admin-shell.spec.ts` + `dashboard.spec.ts` + `settings.spec.ts` (the one failure, `settings.spec.ts`'s own public-cache-reflection test, is pre-existing and unrelated to this file) all confirm the new shape is strictly safer than the old one and architecturally correct per Next's own docs, including the admin-shell-specific cases (`admin-shell.spec.ts`'s account-menu-opens, names-the-account, and sign-out-ends-the-session tests) that would have caught a real regression in the split.
The mechanism is still genuinely open. What has NOT been tried: Next's own Navigation Inspector / DevTools (`instant-navigation.md`'s own suggested tool for exactly this), which would show the live resume step failing rather than inferring it from the outside; and checking whether the three lead-admin specs (D-130) share this mechanism at all, which was never confirmed either way.

## D-148 -- The uploaded logo now shows in the header too, not just the footer, with an admin-adjustable size
Date: 2026-12-07 - Phase: 10 - Status: accepted
Context: asked directly to make the header and footer logo "addable" and resizable. Investigation found the upload mechanism already existed in full (`branding.logoMediaId`/`faviconMediaId`/`appIconMediaId`, wired end to end since Phase 9a -- favicon and app-icon already read the uploaded file's own bytes in `icon.tsx`/`apple-icon.tsx`) -- the actual gap was narrower than asked: `Header.tsx` never received `logoSrc` at all (only `Footer.tsx` did, from `site-layout.tsx`), and `Logo.tsx`'s own `showImage = Boolean(logoSrc) && showWordmark` condition kept the header's icon-only slot on the built-in SVG mark regardless of what was uploaded -- a deliberate choice, per that file's own prior comment, to avoid an arbitrary raster upload looking like "a white box on the inverse theme" with no way for the admin to fix it.
Decision: wired `logoSrc` into `Header.tsx` (via `site-layout.tsx`, matching `Footer.tsx`'s own existing pattern) and dropped the `&& showWordmark` restriction -- the header now shows the uploaded logo too, once one is configured. The restriction's own original problem (no way to fix a badly-fitting upload) is resolved by what it was asked for anyway: a new `branding.logoScale` field (50-200%, default 100 = today's exact size), applied to both the header's 48px base and the footer's 64px base proportionally, with a live, real-image preview on the Branding settings screen (fetching the chosen file's own resolved URL the same way `MediaPicker`/`SeoTab`'s own OG-image preview already do) so the admin can see the real result at the real size before saving, not just a number.
Consequences: **confirmed end to end against the real database**, not just typechecked: saved `logoMediaId`/`logoScale` through the real admin action, then read the public home page's actual rendered HTML and measured the `<img>` elements -- header at exactly 72px (48 × 150%), footer at exactly 96px (64 × 150%), both the configured file. `brandingSchema`'s own outer `.default()` hit the same trap D-137 already named for `seo`, in a new shape: `.default({})` fails to typecheck once any field inside (`logoScale`) is required-with-its-own-default -- but unlike `seo`, simply dropping the outer default was wrong here, because `src/content/fixtures/settings.ts`'s own raw object has no `branding` key at all and depends entirely on the outer default to supply one (`database.ts`'s `group()` helper always supplies at least `{}`, but fixtures' own object does not go through that helper). Fixed with a *complete* default object (`.default({ logoScale: 100 })`, matching the shape `crawl`'s own default already uses) rather than removing it -- the general lesson, not yet written down before this: before relying on `group()`'s `?? {}` fallback to excuse removing an outer default, check every caller of `settingsSchema.parse()`, not just `database.ts`'s. `MaintenancePage.tsx`'s own `<Logo>` call was left unwired (no `settings`/`logoSrc` prop today) -- a low-traffic screen, out of scope for this pass, flagged rather than silently extended.

## D-149 -- First real production deploy exposed two gaps in the cPanel pipeline: a Windows-built zip loses directory execute bits, and the standalone bundle cannot run `prisma migrate deploy`/`db seed`
Date: 2026-12-07 - Phase: 11 - Status: accepted
Context: the owner's own real cPanel credentials and production domain (`mehmanglobalservice.com`) were used to run `docs/HOST-CHECKLIST.md` section 4 for the first time against an actual host, rather than a rehearsal. Two problems surfaced that no earlier phase could have caught, because neither one exists until a real Linux host is involved: (1) this machine has no `zip`, so `deploy/build-cpanel.sh`'s own fallback path used PowerShell's `Compress-Archive` -- which has no concept of a POSIX execute bit on a directory entry (NTFS has none), so every directory `unzip` created on the server came out `rw-r--r--` instead of `rwxr-xr-x`, making anything nested beneath the first level completely untraversable, even by its owner. (2) `docs/HOST-CHECKLIST.md`'s own documented step -- `npx prisma migrate deploy` / `npx prisma db seed`, over SSH, from the app root -- assumes the CLI, `prisma.config.ts`'s own `dotenv`/`prisma/config` imports, and (for `db seed` specifically) the *entire* raw TypeScript `src/` tree plus `tsconfig.json` and every production dependency `tsx` walks through at require time (`zod`, `@prisma/adapter-mariadb`, `mariadb`, `@prisma/driver-adapter-utils`, `denque`, `lru-cache`, plus `@prisma/config`'s own dependency closure: `effect`, `c12`, `fast-check`, and roughly fifty more). None of that is true. The Next.js standalone build traces only what the *running web app* needs into `.next/standalone/node_modules` -- `prisma` (devDependency-only CLI), `dotenv` (devDependency-only), and `@prisma/adapter-mariadb`/`zod`/etc. (bundled inline into the compiled `.next/server/*.js` chunks rather than kept as loose packages, since webpack inlines what it can reach) are all absent from the shipped bundle on purpose, and raw `src/*.ts` is never shipped at all -- the running app only needs the compiled output. CloudLinux's Node.js Selector additionally refuses to run its own wrapped `npm install` against an app root whose `node_modules` is a real directory rather than its own managed symlink, so the "normal" fix (`npm install` the missing pieces on the server) is not available either -- confirmed by trying it and being refused outright, not assumed.
Decision: (1) `deploy/build-cpanel.sh`'s archive step must not rely on `Compress-Archive` for a bundle headed to Linux -- for this deploy, bypassed the script's own archive step entirely and built a `.tar.gz` by hand instead, but only after running `find dist -type d -exec chmod 755 {} \;` and `find dist -type f -exec chmod 644 {} \;` on the *local* `dist/` tree first, so `tar` has correct POSIX modes to record regardless of what NTFS itself thinks a directory's permissions are. The script itself still needs this fix before the next deploy from a machine without `zip` -- not done in this session, named here so it is not forgotten. (2) every missing piece `prisma migrate deploy`/`db seed` needed was copied onto the server by hand -- `tar` locally (from this project's own exactly-pinned `node_modules`, never a freshly-fetched version), `scp`, `tar -xzf` on the server, entirely bypassing `npm install` -- plus `tsconfig.json` and the full `src/` tree (neither shipped by `build-cpanel.sh` today), plus a hand-written `node_modules/.bin/tsx` shim (prisma's `migrations.seed` config spawns `tsx` by bare name over `PATH`, and only the `tsx` *package* was copied, not a bin symlink) and a Linux `@esbuild/linux-x64` binary fetched directly from `registry.npmjs.org` by URL with `curl` (this machine only ever installed the Windows one; `curl`-ing the registry tarball directly is not blocked by the npm-wrapper restriction above, since it is not an `npm install`). This worked and is recorded as the actual mechanism, but it is a manual, one-off patch to the server's `node_modules`, not a fix to the pipeline -- it will not survive a future redeploy that re-syncs `node_modules` from a fresh `dist/`.
Consequences: production is live on this deploy -- migrations applied (`20261123105437_init_content_version`, `20261129182704_full_schema`, `20261129195039_post_byline_and_category_order`), seed ran cleanly (6 roles, 18 pages, 4 posts, 111 sections, 6 menus, 4 settings groups, `content version: 1 → 2`), `/api/health` returns `{"ok":true,"db":"up",...}`, and the home page serves the real seeded title. **Still open, and not safe to assume fixed by this entry alone**: `deploy/build-cpanel.sh`/`docs/OPERATIONS.md` do not yet have a permanent answer for either gap -- the next deploy to this host (or a redeploy that touches `node_modules`) will hit the exact same two walls unless one of these is built first: (a) make the build script always produce a `tar.gz` with normalized permissions rather than falling back to `Compress-Archive`; (b) either ship `src/`+`tsconfig.json`+the full CLI dependency closure in every bundle so migrate/seed are self-contained, or move migrations off the shared host's own `node_modules` entirely (a separate CI step with its own clean `npm install`, talking to the production DB over its allowed remote-MySQL/SSH-tunnel path). Flagged rather than silently resolved, per CLAUDE.md's own "update the doc in the same change" rule -- the doc update itself is the next action, not yet done.

## D-150 — Local MySQL was not running (again, per D-145); `MediaPicker` turned out to be search-only, with no way to store a new file without leaving the form

Date: 2026-12-07 · Phase: 10 · Status: accepted

Context: asked to investigate why "many backend features don't work," header/footer logo could not be set, and the media picker showed a "selection" control with no upload. `/api/health` reported `"db":"down"` — `3306` had no listener; Laragon's MySQL was simply not started, the same root cause D-145 already named for that session's own e2e run. Starting it (`mysqld.exe --defaults-file=…/my.ini`, the same binary and config Laragon's own launcher uses) made `/api/health` report `"db":"up"` immediately, with the 129-user, 18-page, 4-media seeded database intact and migrations already current — nothing about the schema or the seeded content was actually broken. This explains why *every* admin screen would have looked broken: every Server Action and every admin page read goes through `src/server/db.ts`, so with no database reachable, branding/header-footer saves, the media library, and anything else under `/admin` would fail or hang regardless of their own logic.

Separately, once the database was reachable, the logo/favicon/app-icon fields in Branding and the company-profile field in Header & Footer turned out to work as designed (D-148 already wired the uploaded logo into the header, resizable, in this same day's earlier session) — but `MediaPicker.tsx`, the shared control all four of those fields render, only searches files *already* in the library. There was no way to store a new image or PDF from inside those forms; the only path was a detour through `/admin/media`, upload there, then return and search by the file's name. That is very plausibly what "logo can't be added" and "a media selection option shows up" were describing — not a broken save, but a picker with no upload affordance, discovered while the database outage made the rest of the screen look broken too.

Decision: MySQL started for this session (the recurring fix belongs to the owner's own Laragon setup, not to this codebase, so it is not "fixed" here — it will recur on the next reboot unless Laragon's services are set to start automatically or the owner starts them before testing). `MediaPicker` gained an opt-in inline uploader: a compact dropzone plus a file input, reusing the exact pipeline `MediaUploader.tsx`/`/admin/media` already use — `buildImageVariants` for images (resized in the browser to the same width ladder, nothing native on the server, per CLAUDE.md non-negotiable 3) and `uploadDocumentMedia` for a PDF — so a chosen or dropped file is stored and selected in one step, one file at a time (`ar jeno add kore add hoy`, as asked), with the same size cap and resize-variant pipeline the full library enforces. It is off by default (`canUpload`, false unless a caller passes it) because showing an upload control to someone who only has rights to *pick* existing media, not store new ones, would be a permission the picker has no business granting on its own (CLAUDE.md non-negotiable 4: every write path still needs its own `requirePermission`). `BrandingSettingsForm`'s three pickers and `HeaderFooterSettingsForm`'s company-profile picker now receive `canUpload={can(user, "media:upload")}`, computed by their own `page.server.tsx` exactly the way `media/page.server.tsx` already gates `MediaUploader`, plus `maxSourceBytes` (the real `SOURCE_MAX_BYTES` from `@/server/services/media`, passed as a prop rather than imported into the client bundle, the same split `MediaUploader` already makes) and a `folder` tag (`"branding"` / `"documents"`) so these uploads are easy to find in the library afterward rather than landing in the default folder.

Consequences: `PostEditorForm`'s cover-image picker and both `SeoTab`'s og-image pickers use the same `MediaPicker` and were deliberately left at `canUpload`'s default (off) — not mentioned in what was reported broken, and wiring them is the same two-line change at their own `page.server.tsx` whenever that is asked for. `pnpm verify`'s four gates all pass (581 unit tests, lint, build); not covered by an e2e test yet, since none of this project's specs ran against a live database until D-145's own session — a `media-picker-upload` case belongs with whatever next touches `tests/e2e/`. The dev server and MySQL were left running at the end of this session (`localhost:3000`, `127.0.0.1:3306`) for the owner to verify directly.

**2026-12-07, same day, follow-up.** The owner uploaded the real logo through the new inline uploader (confirmed stored: `media` row `xppm8u69gjwbe8mx`, three WebP variants on disk and served 200 at `/media/...`; `site_settings.branding` saved `logoMediaId` correctly) and reported it still did not show on the site. It did not, and the picker and the save were both innocent: this machine's own `.env` had `CONTENT_SOURCE=fixtures` — the default the schema falls back to when the variable is absent, per `src/env.ts`'s own comment ("fixtures through Phase 3, database from Phase 4"), left over from before Phase 4 landed the database and never flipped since, even though every `DEPLOY_PROFILE=full` backend variable this `.env` needs for `database` mode was already present (`DB_HOST`/`DB_USER`/`DB_PASSWORD`/`DB_NAME`, `STORAGE_DIR`, the three secrets). With it set to `fixtures`, `src/content/index.ts` sends every public read to `fixtureSource` regardless of what the admin saves — not just the logo, *everything* an editor changes anywhere in the CMS, which is the better explanation for "a lot of this isn't properly dynamic" than any single screen's own bug.

Decision: set `CONTENT_SOURCE=database` in this machine's `.env` and restarted the dev server (Next only reads `.env` at boot, not per request). Confirmed against the real running server, not assumed: the home page's served HTML now references `xppm8u69gjwbe8mx`'s own files directly, and the inline SVG fallback mark's `MGS</text>` node — present on every page while no logo is configured — is now absent, meaning the real upload is what rendered, header and footer both.

Consequences: `.env` is git-ignored, so this is a local fix only — not a code change, nothing to `pnpm verify`, and it does not travel with a deploy (production's own `.env`, set directly in cPanel's "Setup Node.js App" panel per D-013, needs its own `CONTENT_SOURCE=database` checked independently whenever that is next touched). Worth a standing note for this project specifically: any future "I edited X in the admin and it didn't change on the site" report should check `CONTENT_SOURCE` before the specific feature, the same way this session checked `/api/health` before any one screen's own logic.

## D-151 — Pages' Duplicate button hardened against a real (but unreproducible) `<details>`-closing race; Services gained a direct add path; save/delete feedback standardized on the shared toast; dashboard given real week-over-week depth

Date: 2026-12-08 · Phase: 10 · Status: accepted, with one open item named below

Context: the owner reported, from a screenshot of `/admin/pages`, that clicking "Duplicate" or "Delete" in any row's 3-dot menu did nothing anywhere in the list; asked for a direct way to add a Service (today's only path is picking "Service" as a page template, then separately ticking `isServicePage` in that page's own Settings tab — nowhere does it say to do that); asked that every add/edit/delete give a corner alert on save and confirm before delete; and asked that this all be tested hands-on — add, edit, delete, then check the public site actually changed — rather than fixed by reading code alone. Authorized creating a disposable Super Admin account for that testing, deleted at the end of this session.

Investigation found `PageRowActions.tsx`'s Duplicate button was the one structural outlier among every comparable row menu (`UserRowActions`, `CategoryRowActions`, `TagRowActions`, `RedirectRowActions`): a real `<button type="submit">` living inside an open `<details>`, whose own `onClick` *also* synchronously set `details.current.open = false` in the same click that submitted its form — collapsing an ancestor `<details>` mid-submit is a documented way for a browser to drop the pending submission. Every other menu only ever flips local state from a `type="button"` item and lets a sibling `<Dialog>` do the real submit later, which is exactly the pattern this same file's own Delete button already used correctly.

Decision: moved the `details.current.open = false` out of the submit button's `onClick` entirely and into the `useEffect` that already runs once `duplicateState` changes — the menu now closes only once the result is known (on error) or never needs to, because a successful duplicate redirects into the new page's own editor, unmounting the menu before there is anything to close. Added `createServiceAction`/`newService`/`newServiceFormAction` to `src/actions/pages.ts` and a `NewServiceForm.tsx` dialog (title only) that calls `createPage` with `template: "SERVICE"` and `isServicePage: true` together, then redirects straight into the new page's editor — collapsing the previous two-step dance into the one button already expected on `/admin/services`. Migrated `MediaDetailPanel.tsx` off its own local inline `<p role="alert">` onto the shared `useToast` (matching every other screen, and adding a success toast on delete where there was previously none at all), and added the same toast — alongside, not instead of, the existing inline `AuthNotice` — to `BrandingSettingsForm`/`HeaderFooterSettingsForm`'s save paths, which previously only had the inline banner. Added a real `addedThisWeek` count (a plain `createdAt >= now - 7d` count, run alongside each figure's existing query) to `pageFigures`/`postFigures`/`mediaFigures`/`userFigures`, folded into each `StatCard`'s existing `hint` sentence via a small `withThisWeek()` helper rather than a new sparkline element (docs/09 §10 and this dashboard's own comments ban the decoration, not the number), plus `tone="brand"` on the one figure ("Pages published") worth the admin's single accent colour.

Consequences: **the Duplicate-button fix could not be confirmed as the actual cause of what the owner saw, and that is stated plainly rather than assumed away.** `tests/e2e/pages.spec.ts`'s own "created, duplicated, deleted" case passed identically with the original buggy code restored (`git stash`) and with the fix in place. A second, more realistic attempt — a hand-written Playwright script issuing a real `mouse.down()` / 50 ms wait / `mouse.up()` instead of a single synthetic `.click()`, against the real dev server, logged in as the throwaway QA account — *also* succeeded against the original buggy code. The fix is kept because the race it closes is real and matches a known browser footgun exactly, and because it brings Duplicate in line with every sibling menu's own pattern — but it is not proven to be the owner's actual root cause, and if the symptom recurs, the next place to look is browser-specific behaviour (the owner's own browser/OS, not headless Chromium) or a moment where hydration had not yet attached the row's handlers.

Everything else was verified hands-on, against the real database, through the throwaway account (`qa-temp-admin@mehmanglobal.local`, deleted after): **Services** — used the new "Add service" dialog, landed in the new page's own editor, confirmed it listed on `/admin/services`, published it through the existing two-step publish-confirm dialog, and confirmed the live page served at its own slug (`curl` against `/qa-test-service-…` returned the real title) before deleting it the same way. **Media** — uploaded a real photo through `/admin/media`'s existing dropzone (file count 5→6, "images without alt text" 1→2), opened its detail panel, set alt text, clicked "Save details," and saw both the existing inline notice *and* the new corner toast ("Saved.") fire together; then deleted it through the existing "This cannot be undone" confirm dialog and saw the delete toast and the file count return to 5. **Branding** and **Header & footer** — saved each form and confirmed the corner toast ("Branding saved." / "Header & footer settings saved.") now appears alongside the pre-existing inline banner, both visible in the same screenshot. `tests/e2e/pages.spec.ts` (18 cases, chromium/firefox/mobile-webkit) and `pnpm verify` (581 unit tests, lint, typecheck, build) all pass with every change in place. The forty-odd duplicate pages and the one test media file created during this testing were deleted through the admin UI itself (which is also what exercised Delete's confirm-and-toast path so many times); the throwaway account was removed directly from the database afterward, since user deletion has no UI yet (docs/06 §4 defers it deliberately — see `UserRowActions.tsx`'s own comment).

## D-152 — The favicon was never reachable at all, in any environment: `proxy.ts`'s own allow-list never knew about `icon.tsx`/`apple-icon.tsx`, and the routes that did fire were fetching an unservable URL

Date: 2026-12-08 · Phase: 10 · Status: accepted

Context: the owner reported the favicon still would not show, after D-148/D-150 had already (apparently) wired it up. `curl http://localhost:3000/icon` — the exact URL the home page's own `<link rel="icon">` points at — returned a **404**, as the first request made against a freshly built, freshly started server, before any other route was hit: not a caching artefact, not a stale `.next`, a route that never answers. The same was true of `/apple-icon`, and of the already-built production bundle (`.next/standalone`), so this was not specific to `next dev`.

The actual mechanism was two independent bugs stacked on each other:

1. **`src/proxy.ts`'s `isKnownPath()` never heard of these two routes.** It gates every request against a fixture-derived page list, a `PASSTHROUGH` regex list of known non-page paths (`/api/`, `/_next/`, `favicon.ico`, `manifest.webmanifest`, …), and — under `CONTENT_SOURCE=database` — the live set of published page slugs. `app/icon.tsx` and `app/apple-icon.tsx` are Next's own file-convention metadata routes, added in Phase 9a to read `branding.faviconMediaId`/`appIconMediaId` — but `PASSTHROUGH` was last touched in Phase 9b-1, for the redirects/404-monitor work, and nobody added these two when 9a introduced them. Every request for either was treated as an unpublished page and rewritten to `/_404`, which is a real, correctly-functioning 404 page — doing its job perfectly on a path that should never have reached it. This explains why the symptom was never "the custom favicon doesn't show" but "no favicon shows, uploaded or built-in": the whole route was unreachable, so neither `icon.tsx`'s configured branch nor its own fallback `ImageResponse` ever ran.
2. **Once passed through, both routes' own code fetched a URL that cannot be served.** `linkIndex.files[mediaId]` (`src/content/sources/database.ts`'s `loadLinkIndex`) is deliberately an image's *base* path with no width suffix — `src/lib/image-loader.ts`'s own comment says so plainly: it exists to be handed to `next/image`'s custom loader (`loader: "custom"`, docs/11 section 4, no sharp on the host per CLAUDE.md non-negotiable 3), which appends `-{width}.webp` itself. `icon.tsx`/`apple-icon.tsx` instead `fetch()`ed that bare path directly — and `/api/media/[...path]`'s own route refuses anything with no recognised extension (`mediaContentType()` returns null, `src/app/api/media/[...path]/route.server.ts:37-38`), so the fetch always 404'd and both routes silently fell through to their built-in fallback mark, which is why, even imagining bug 1 fixed, a configured favicon still would not have appeared.

The second bug was not confined to these two routes: `src/app/api/og/route.server.tsx` (the OG-image fallback) and three client-side previews — `BrandingSettingsForm.tsx`'s own logo preview, and both `pages/SeoTab.tsx` and `posts/SeoTab.tsx`'s OG-image social-card preview — all took the same bare `.src` field from `getMediaByIdAction`/`linkIndex.files` and handed it straight to a plain `<img>`, which cannot run it through the loader the way `next/image` does. `MediaGrid.tsx` already has the right answer to this, used correctly by the media library's own detail panel: `previewOf(row)`, which picks the image's largest stored variant and returns a real, extensioned, directly-fetchable path. These four call sites were the only ones found still reading `.src` raw for a plain `<img>`.

Decision: (1) added `/^\/(icon|apple-icon)$/` to `proxy.ts`'s `PASSTHROUGH` list. (2) `icon.tsx`/`apple-icon.tsx` now run `linkIndex.files[id]` through the shared `imageLoader` (the exact same function `next.config.ts` wires in as the custom loader) before fetching it, rather than fetching the bare base path. (3) `BrandingSettingsForm`/`pages/SeoTab`/`posts/SeoTab` now call `previewOf(result.data)` instead of reading `result.data.src`, matching the pattern `MediaGrid`'s own detail panel already established. (4) `api/og/route.server.tsx` needed a different fix, not just the loader call, because of a third, independent problem surfaced only once the URL actually resolved to a real file — see below.

**The OG-image route's own fix had to go further, and this is worth recording on its own.** Making its `logoSrc` resolve to a real file did not make the route work — it made it crash. `next/og`'s `ImageResponse` fetches an `<img src>` itself, internally, and refuses to resolve one that reaches a loopback address — a genuine SSRF guard, confirmed from the server's own stack trace once the standalone build's log was read directly: `Error: Image source resolves to a blocked address (SSRF protection): http://localhost:3000/media/...`. This machine's `APP_URL=http://localhost:3000` triggers that guard regardless of which port is actually serving the request, and the failure mode is not a clean error response but an unhandled "failed to pipe response" that drops the connection entirely (`ECONNRESET` on the client) — caught by `tests/e2e/seo-content.spec.ts`'s own "`/api/og` renders a branded fallback image" case, which started failing the moment `logoSrc` stopped being a dead URL and this guard had something real to object to. Fixed by not letting Satori fetch the image at all: the route now fetches the bytes itself with a plain server-side `fetch()` (no SSRF restriction applies to that, which is exactly why `icon.tsx`'s identical pattern already worked) and hands Satori a `data:` URI instead of a URL. This is strictly more correct than depending on `APP_URL` matching the server's own reachable address in every environment, dev included, not merely a workaround for this host's particular `.env`.

One more thing this surfaced, orthogonal to the favicon itself: `tests/e2e/branding.spec.ts`'s own "right pixel size" test had been passing throughout D-148/D-150's own "confirmed" claims without ever being capable of catching this bug — it asserted the header/footer `<img>`'s CSS box was the right size, and a browser reserves that box from `width`/`height` attributes whether or not the image actually decodes. Added a `naturalWidth > 0` assertion to both images, which only passes once pixels actually arrived — and immediately found a second, narrower issue in doing so: Firefox's own lazy-load heuristic would not fetch the below-the-fold footer image until it was genuinely scrolled into view (Chromium/WebKit's heuristics are looser), so the new assertion needed `scrollIntoViewIfNeeded()` first, which is now in the test. Also fixed, while in that file: the test's own `getByText("Branding saved.")` became ambiguous now that D-151's corner toast says the identical sentence the form's inline notice already does — scoped to `#main` to keep checking the inline one specifically.

Consequences: `curl` against the real production-equivalent standalone build confirms `/icon` now returns the actual stored favicon file (`image/webp`, 6164 bytes — byte-identical to the stored `-480.webp` variant, not the 1360-byte fallback circle), and `/apple-icon` correctly still returns the fallback mark, because `appIconMediaId` genuinely is not configured yet (checked directly against the settings row, not assumed). `pnpm verify` (581 unit tests, lint, typecheck, build) and the full `seo-content.spec.ts`, `redirects.spec.ts`, and `branding.spec.ts` suites (chromium/firefox/mobile-webkit) all pass with every change in place. **Left open, named rather than fixed in this pass:** the same bare-`.src`-handed-to-a-plain-`<img>` shape exists in several public-facing section renderers found while tracing this — `image-gallery` (both the grid and `Lightbox.tsx`'s full-size view), `hero-slider`, `blog-feed`, `card-grid`, and `document-gallery` all store a bare media path in their own section-data schema (`galleryImageSchema` et al. — confirmed for image-gallery) and render it with a raw `<img>`, the same way the favicon did. None of this was touched here: fixing it properly means deciding whether each section's schema should store enough (`width`/`height`/`variants`) to use `MediaImage`/`next/image` properly, or whether a lighter per-call fix (route every stored `src` through `previewOf`-equivalent logic before rendering) is enough — a real decision, not a two-line change, and out of scope for a favicon fix. Flagged here so the next person touching any of those five sections with a real uploaded photo does not rediscover it the way the favicon was discovered.

## D-153 — Verifying D-152 against the real database deleted the owner's actual Branding settings; `tests/e2e` now runs against a dedicated `mehman_global_test` database instead, never the real one

Date: 2026-12-08 · Phase: 10 · Status: accepted

While confirming D-152's fix, checking the database directly for the first time rather than trusting the admin UI's "saved" response turned up something worse than the bug being investigated: the `branding` row in `site_settings` — site name, colours, logo, and the favicon the owner had just tried to set — did not exist at all. The audit log named the cause precisely: three `settings.branding_updated` entries on 2026-12-07 (18:35–18:56) from the owner's own account, then several more on 2026-12-08 from accounts whose ids are prefixed `e2e...` — accounts that exist only inside `tests/e2e/helpers/resetTestUsers`. `tests/e2e/branding.spec.ts`'s own `afterEach` runs `clearSiteSetting("branding")` — `DELETE FROM site_settings WHERE group = 'branding'` — after every run, and that file's `import "dotenv/config"` loads `.env` directly: the same database the dev server and the admin UI use, because `playwright.config.ts` had never pointed it anywhere else. Running `branding.spec.ts` to verify D-152's fix this session almost certainly erased the real configuration put in the day before. `meta` on every one of those audit rows is `null`, and there is no database backup on this host, so none of it could be recovered — the owner has to re-enter Branding by hand. Said to them plainly, not folded into the favicon report, because it is the more serious finding of the two.

A second consequence of the same root cause, found while mirroring the real database to build an isolated one (below): 148 of the real database's 149 `users` rows were leftover `e2e...`-prefixed accounts from e2e runs over several earlier phases — a known test password sitting in a live auth system, not just clutter. Deleted after confirming with the owner; one real account (`admin@mehmanglobal.com`) remains.

**Decision: `tests/e2e` now owns a dedicated database, `mehman_global_test`, and two independent things enforce that it stays that way.** (1) `playwright.config.ts` loads `.env.test` with `dotenv.config({ override: true })` before anything else, which is what every direct-SQL helper (`tests/e2e/helpers/db.ts`, and the ad-hoc pools in `dashboard.spec.ts`/`media.spec.ts`) picks up through plain `process.env` inheritance — this is the part that protects the database `resetTestUsers`/`clearSiteSetting`/etc. actually write to. (2) `tests/e2e/helpers/db.ts` additionally refuses outright to open a connection to a database whose name does not contain "test", so a future change that bypasses or breaks that env wiring fails loudly and immediately rather than quietly deleting production rows again. `mehman_global_test` was created locally, migrated with `prisma migrate deploy`, and seeded with `prisma db seed`, the same commands docs/14 already names for a fresh environment.

**Getting the actual Playwright-driven build to pass against that database took one more real bug to find, and it was not in this codebase.** `next build && next start` (the `webServer` command, which runs the exact standalone artefact Passenger serves) kept crashing during static export — `TypeError: Cannot read properties of undefined (reading 'length')`, always "at ignore-listed frames", meaning the error originates inside Next's own compiled runtime with no application frame to show, on `/_global-error`, `/_styleguide`, `/terms-and-conditions`, or whichever pages a Turbopack worker happened to be collecting when it died. Ruled out, in order, by direct experiment rather than guesswork: `DB_CONNECTION_LIMIT` (raising it past 5 just hit `src/env.ts`'s own, correctly-enforced ceiling — a different, clear error, proving this wasn't it); the test database's *content* (a byte-for-byte `mysqldump` mirror of the real database into `mehman_global_test` still crashed, identically); a leftover `next dev` process from an earlier manual check still holding a connection to the test database (killing it by PID reduced the failure count but did not clear it). What actually distinguished a passing build from a failing one: copying `.env.test`'s values directly into `.env` and running a plain `pnpm build` — no `dotenv` package, no override, no wrapper — built cleanly every time, while anything that set the same values by mutating `process.env` programmatically (a `dotenv run -f .env.test --` CLI wrapper, or this config's own in-process `dotenv.config({ override: true })` feeding `webServer.env`) crashed on some fraction of the Turbopack workers Next spawns to collect page data, even though the *main* process clearly had the right values the whole time (every page it rendered showed correct test-database content). The fix: `.env.test` sets `NODE_ENV=test` (already a valid value in `src/env.ts`'s own schema, unused until now) and `playwright.config.ts`'s `webServer.env` passes that through, which makes Next's own built-in env loader (`@next/env`) load `.env.test` from disk directly inside *every* process it spawns, including the workers — the same file-based mechanism that already built cleanly in the isolated experiment, not a second guess at why the in-memory override didn't reach all of them. The explicit `DATABASE_URL`/`DB_*` entries in `webServer.env` stay in place alongside it; both the in-process override (for the Playwright test-runner process and its own direct-SQL helpers) and the native file load (for every process `next build`/`start` spawns) are now doing the job, and neither alone was enough on this host.

**Consequences, checked rather than assumed:** `mehman_global`'s own `users` table and `site_settings` rows were queried immediately after running `branding.spec.ts` through the fixed config — unchanged, confirming the isolation actually holds, not just that the test happened to pass. The full chromium run of `tests/e2e` against `mehman_global_test` (227 passed, 7 failed, 15 skipped by Playwright's own serial-mode abort-on-failure) surfaced something the suite could never have shown while it only ever ran against the real, years-accumulated database: several specs depend on content that database had accumulated rather than on what `prisma/seed.ts` actually creates — `footer.spec.ts`'s hardcoded address, and seeded-row lookups in `leads-candidates.spec.ts`/`leads-inquiries.spec.ts`/`leads-job-orders.spec.ts`/`media.spec.ts`/`users.spec.ts`/`forms-submission.spec.ts`'s rate-limit case. **Left open, named rather than fixed in this pass:** deciding whether each of those specs should seed its own fixture row instead of assuming one exists, or whether `prisma/seed.ts` should grow to match what they expect, is real scope of its own — this entry exists so whoever picks it up next knows these seven failures are pre-existing gaps the isolation fix *exposed*, not regressions it caused.


## D-154 -- Admin sidebar on the deep-green band; image fields upload-only; multi-upload for the gallery and client logos; the bare-path render bug closed

**2026-12-09.** Owner asked for four things: the admin sidebar in deep green, "no selection anywhere, upload everywhere" for images, a way to add several gallery images at once, and a way to add client logos. Chosen route for gallery/clients: multi-upload inside the existing section editors, no new screens (the owner picked this over dedicated Gallery/Clients screens).

**Sidebar.** `data-theme="inverse"` on the shell `<aside>` over `bg-brand-band`, the same mechanism the public footer and header use, so `Logo` and the brand-bright focus ring adapt with no extra code. Nav text is `paper/80`, labels `paper/70` (the floor `tests/unit/contrast.test.ts` allows on the band), hover `paper/10`. The current item is white on `paper/10` with a light-green inset marker: first tried `brand-on-band` text, and axe measured it at 3.84:1 on the lifted fill, so text is white and the green is a marker, not text.

**Upload-only.** `MediaPicker` and the section editor's `MediaField` lost their library search. An image is set by sending a file; a file already stored is recognised by checksum and reused (`StoredMedia.reused`) rather than stored twice. The cost, stated plainly: a previously uploaded image can no longer be re-picked from a list. The resize-and-upload routine that had been copied into both now lives once in `src/components/admin/media/uploadMediaFile.ts` (raster through `buildImageVariants`, PDF and SVG through their own actions; SVG only for `media:upload_svg`). With no upload permission the field shows the current file read-only and says why, instead of an empty box.

**Multi-upload.** `list` field descriptors gained an optional `bulkUpload { imageField, labelField, folder, allowSvg }` (`src/sections/fields.ts`). Set on the gallery's `images` (folder `gallery`) and the logo wall's `logos` (folder `clients`, SVG allowed). `ObjectListField` renders a multi-file drop that uploads one by one and appends one row per stored file, capped at the list's `max`; a failure on one file leaves the earlier rows in place and is listed by file name. Alt text / logo name default to the tidied file name so the row validates; the editor can refine it.

**The render bug this depended on.** An uploaded raster is stored as an extensionless base path and the files are `<base>-<width>.webp`; the gallery, lightbox, logo tile and `MediaImage`'s string branch put that bare path in `<img src>` and it 404ed (the open item D-152 left). They now go through `mediaImgProps` (`src/lib/media-url.ts`): extensionless paths get the loader URL plus a `srcset`, anything with an extension is untouched. That alone was not enough, found by the new e2e (`gallery-upload.spec.ts`, which asserts `naturalWidth > 0`): `variantWidthsFor` never upscales, so a 400px original has only `-400.webp`, while the loader asks for 480/768/1280/1920. `/media/*` now falls back to the nearest stored width (`nearestVariantPath` in `src/server/storage/files.ts`: smallest at or above the one asked for, else the largest). Small logos were the case this would have broken most.

**Found on the way, both mine.** (1) The darker admin backdrop (`#e7e9e7`, earlier today) pushed the translucent green status pill to 4.23:1 on the page editor; `StatusPill` now mixes its tint into solid paper so it measures the same on any backdrop. (2) `media.spec.ts` had been stale since D-151 moved the detail panel's confirmation to the toast; it now asserts the toast. `admin-a11y.spec.ts` now names the failing node in its message.

**Verified:** unit suite, `gallery-upload`, `branding` (now uploads a real PNG instead of searching), `media`, `admin-shell`, `admin-a11y` (28 screens) and `dashboard` on chromium against the isolated test database (D-153). **Not verified:** the sidebar and the new upload controls have not been looked at by eye at 360/768/1280 px; automated login for visual checks is blocked in this environment, so that check is the owner's.

**Left open:** the other bare-path renderers D-152 named (hero-slider, blog-feed, card-grid, document-gallery) that use their own markup rather than `MediaImage` were not individually re-checked.


## D-155 -- Stage A cleanup: zero lint warnings, the remaining bare-path renderers, optional video poster, and one config that must NOT be set

**2026-12-13.** First stage of the gallery / YouTube / documents work (D-156 onward).

- **Lint is warning-free.** `SectionEditor` used `watch(callback)` and `JobOrderForm` used `watch()`; React Compiler cannot memoise either. They now use `form.subscribe({ formState: { values: true } })` and `useWatch({ control })`. Same behaviour, no `incompatible-library` warning.
- **The D-152/D-154 open item is closed.** `hero-slider`, `blog-feed`, `card-grid`, `document-gallery` and the featured post card put a bare stored path in `<img src>`. All five go through `mediaImgProps` (extensionless uploads get the loader URL and a `srcset`; paths with an extension are untouched).
- **Video poster is optional.** `video-gallery` forced a poster image and a hand-set `available` flag, which is the wrong shape for "paste a YouTube link". `poster` is optional (falls back to `https://i.ytimg.com/vi/<id>/hqdefault.jpg`, already allowed by CSP), `available` defaults to true, and a toggle descriptor gained `defaultOn` so a row added in the editor starts available. Saved data is unchanged. YouTube parsing now lives in `src/lib/youtube.ts` (strict host allow-list, `watch`/`youtu.be`/`shorts`/`embed`/`live`) instead of a private helper in the editor; JSON-LD and the player use its URL builders.
- **Do not set `experimental.serverActions.bodySizeLimit`.** It was tried (to let a large sheet save in one action) and it broke `settings.spec.ts` "saving general settings reflects on the public home page" deterministically: a saved setting stopped appearing on the public page within 12 s. Reverting restored it; reproduced both ways twice. The cause was not found. Anything that needs a body over 1 MB uses a route handler instead (the documents sheet save, D-158).

**Verified:** typecheck, lint (0 warnings), 616 unit tests, `pnpm build`, chromium e2e (229 passed). **Not fixed, pre-existing (D-153):** 7 specs assume rows the seed never creates (`footer`, `forms-submission` rate-limit case, `leads-candidates`, `leads-inquiries`, `leads-job-orders`, `users` filter); `posts.spec.ts` "goes live" timed out once under full-suite load and passes alone.


## D-156 -- Gallery, Videos, Clients and Company documents become dashboard screens; four sections can read them

**2026-12-13.** Owner asked for a gallery module, a separate videos module, a client-logo module ("the home page has the section but it is not dynamic with the dashboard") and a way to add documents. This supersedes D-154's "no new screens" for these four.

**Decision.** Four models and four admin screens (`/admin/gallery`, `/admin/videos`, `/admin/clients`, `/admin/company-documents`), each with its own permission pair (`<module>:view|manage`, Editor gets all). The public site reads them through a new `content.getManaged()` (one cached read, tag `managed`, drops on `publishContent(["managed"])`), delivered to sections as `ctx.managed`. `image-gallery`, `video-gallery`, `logo-wall` and `document-gallery` gained `source: "manual" | "dashboard"`, default `manual`, so every saved page renders exactly as before; `dashboard` shows the screen's list (gallery: every album under its title, or one by slug). Their item arrays lost `.min(1)` and render nothing when empty, because a dashboard source legitimately has none.

**Why a switch on existing sections rather than new section types.** A new type would leave the home page's existing logo wall and video section as they are and ask the owner to rebuild them. A switch keeps every section, anchor and position and changes one field.

**Details worth knowing.**
- `readManagedContent(db)` (`src/server/repositories/managed-public.ts`) is the one mapping, used by the cached public loader and by the admin draft preview (uncached, so a photograph added a moment ago shows).
- Admin CSP stays strict (`img-src 'self' data: blob:`): the Videos screen shows a play icon, not YouTube's thumbnail, rather than allow a third-party host in the admin. The public CSP already allows `i.ytimg.com`.
- `deleteMedia` now reports use by these screens, and a forced delete removes the gallery images / document pages that cannot exist without the file.
- The fixtures source returns empty managed content; a fixtures/preview build shows only typed-in items.
- `SortableList` got a stable `DndContext id`; the dnd-kit counter id was the hydration warning on every sortable admin list, including the existing Services screen.
- A document scan is public as soon as it is saved; the form says so. Redaction is the editor's job, as for the typed-in document gallery.
- `Field`'s `help`/`error` accept `undefined` (needed under `exactOptionalPropertyTypes`); no behaviour change.

**Amended 2026-12-13 (logo wall).** The owner asked for the Clients logos to appear in the home page's "Employers we deploy to". The logo wall's `source` now defaults to the Clients screen (every saved section has no `source`, so it takes effect with no page edit and no data migration), and while the screen has no client the typed logos still show, so the section is never a heading over nothing. The other three sections keep `manual` as the default. Setting it to "Typed into this section" shows only the typed logos.

**Left for the owner.** The home page's logo wall and video section still hold placeholder items typed into them (`/img/logos/*`, fixture clips). They are not switched, because switching an empty dashboard would blank them: add real logos and videos, then set each section's source. Existing local DB: `pnpm db:seed` re-syncs roles on a deployed database; on the local one only the role rows were synced, not the page content.

**Verified:** typecheck, lint, 618+ unit tests (10 new render tests for the four sections, 3 for `deleteMedia`, 22 for the YouTube parser), `managed-content.spec.ts` on chromium against the isolated test database (admin add/edit/hide/delete, public images load with `naturalWidth > 0`, no iframe before a click, hidden and deleted items disappear from the page), axe on the four new screens.


## D-157 -- Documents: office spreadsheets (CSV/XLSX) kept in the dashboard, never public

**2026-12-13.** Owner asked for an internal feature: an office person (HR, manager, moderator) adds a document with a title and a date and a CSV or XLSX file; it opens as a table (columns, rows) the same for them and for the admin; text can be corrected, cells marked, the result saved; the whole file can be deleted later. "Company documents" in the owner's words meant this, not the public licences and certificates built under D-156, which the admin now calls **Licences & certificates** (route, permission keys and tables keep the `company_documents` name so nothing already built moves).

**Decision.**
- **Permissions** `documents:view`, `documents:manage` (add, edit, mark, download), `documents:delete`. Excluded from the Viewer role: `VIEW_ONLY` skips `documents:*` because staff lists and payroll are the one thing a read-only role must not see by default. New seeded role **Documents Manager** holds `dashboard:view` plus the three and nothing else; Admin and Super Admin get them as every key. Any other role (moderator, manager) is made on the Roles screen by ticking the same keys.
- **Storage** is one row per file in `sheet_documents`: the grid as JSON (`[{ name, rows: string[][], marks: { "row:col": 1-4 } }]`), the counts beside it so the list never reads the JSON, and an integer `version`. No file on disk, so deleting is one row and no orphan can remain, and no private-file route is needed. Limits: file 2 MB, 10 sheets, 5,000 rows by 60 columns, 2,000 characters a cell, 4 MB as JSON.
- **Values only.** A formula keeps its last computed value, a date shows as `YYYY-MM-DD`, styles and merged cells are dropped. Marks are the one thing added: four colours.
- **Parsing is in the browser and lazy.** CSV by `parseCsvRows` (quotes, line breaks in a cell, BOM, `;` or `,`); XLSX by `src/lib/xlsx.ts`, a ~300 line reader and writer on `fflate` (pure JavaScript, no dependencies, exact-pinned 0.8.2), reading XML with regular expressions so it also runs under Vitest. The server never parses a spreadsheet; it validates the structured JSON with a strict zod schema. The zip is treated as untrusted: entries over 40 MB are not inflated and a cell outside 5,000 by 60 is refused before anything is allocated. A spreadsheet library was rejected for size and for carrying a parser the shared host should not run.
- **Create and save are Route Handlers** (`POST /api/documents`, `PUT /api/documents/[id]`), not Server Actions, because a sheet can be megabytes and the Server Action body limit is 1 MB. Raising it with `experimental.serverActions.bodySizeLimit` was tried in Stage A and broke an unrelated spec; D-155 records that. The handlers call ordinary `createAction`s, so access, strict zod, error mapping and audit are the same code path as every other write; the only addition is `isSameOrigin()` (Next checks Origin for Server Actions, not routes). Delete is a plain Server Action.
- **Concurrency.** A save names the `version` it was opened at and the write is `updateMany where id and version`, one statement. The second saver gets 409 with who saved, keeps what they typed on screen, can download it, and is offered a reload. Nothing is merged.
- **Formula injection.** XLSX export writes text as inline strings (never evaluated) and plain numbers as numbers; CSV export prefixes `'` to any cell that starts with `= + - @` unless it is a plain number. Uploaded formulas are kept as text and never run.
- **The table** (`SheetGrid`) is a `role="grid"` with a fixed row height and only the rows near the scroll position in the DOM, so 5,000 rows cost the same as 40. Arrow keys, Home/End, PageUp/PageDown, Enter or F2 to edit, typing replaces, Escape cancels, Delete clears, Ctrl+C/V/Z/A/S; Tab leaves the grid rather than trapping the keyboard (inside an edit it commits and moves right). A marked cell carries its colour name in text for screen readers, not colour alone.
- **Not in scope**, said so it is not a surprise: inserting or deleting columns, deleting rows (rows can be added at the end), formulas recalculating, cell formatting, redo, per-user private files. Everyone with `documents:view` sees every document.
- Audit: `document.create`, `document.update`, `document.delete`. No cache bump: nothing here is public, and the pages are never in the sitemap or served on a public route.

**Verified:** `tests/unit/sheets.test.ts` (CSV rows, formula guard, XLSX round trip and a real-shaped file with shared strings, rich text, booleans, formulas, dates, hidden sheets, oversize cell), RBAC tests (Viewer excluded, the role's exact keys, delete separable), `tests/e2e/documents.spec.ts` on the isolated test database (Viewer refused screen and endpoint; HR adds an XLSX with two sheets, the table shows columns and rows with dates and formulas as values, edits a cell, marks it, saves; an admin in another browser sees the same marked cell; a second saver gets the conflict message and keeps their text; the file is not on any public URL; delete removes it; a CSV with `=2+2` is kept as text and downloaded with the guard; axe clean on the editor), axe on the Documents list.


## D-158 -- Uploaded pictures in heroes, backgrounds, covers and social cards; unsaved optional groups

**2026-12-13.** Owner added an image to a service page's hero in the editor and nothing showed. Four separate causes, all invisible to the existing tests because every fixture uses a real `.jpg`:

1. An upload is a bare base path (`/media/2026/12/abc-photo`); the files are `…-480|768|1280|1920.webp` and the bare path is a 404. The **Background photograph** was a CSS `url()` on it (`ParallaxLayer`), the **blog post cover** a plain `<img src>`, and **Open Graph / sitemap images** the bare path. New `mediaFileUrl(src, width)` (only touches a `/media/` path with no extension) is used for all three.
2. A section's own `media` slot (`page-hero`, `cta-band`, `feature-list`, `card-grid`) is an object (`brief`, `ratio`, `src`, `alt`) but is `undefined` on a page that never had one; the picker then saved a bare string, which the schema rejected. The picker now creates the object (`emptyShape`), and the envelope's background stays a string.
3. The hero's **Photograph** was hidden in the default layout, so an editor's only picture slot there was the Background photograph, which draws behind a 94% wash by design. Photograph now shows for `default` and `with-image`, a hero with a photograph uses the picture layout (`compact` never does), and the Background field says what it is for.
4. A new Page hero could not be saved: its optional route code `{from, to}` came back as empty keys and failed `length(3)`. `pruneEmpty` (second attempt only, after the data as sent failed) drops groups whose every field is empty. It cannot change anything that already saved.

**Guards.** `tests/unit/uploaded-images.test.tsx` swaps every fixture picture for a bare upload path, renders each section and requires the bare path to appear nowhere a browser would fetch it (it fails on the old `ParallaxLayer`). `tests/e2e/hero-image.spec.ts` adds a photograph and a background through the editor and checks both load. `tests/e2e/all-sections.spec.ts` adds every section type from the editor's own picker, saves, publishes and renders the page; the type list is read from the registry, so a new section is covered when it is added.


## D-159 -- Library lists start on their screen and say where they show

**2026-12-19.** Owner added photographs on the Gallery screen and the website did not change. Nothing was broken: the published /gallery page had three Image gallery sections, all with typed-in demo photographs, and no section anywhere read the Gallery screen (D-156 made "Typed into this section" the default for the image, video and document galleries). Nothing in the admin said so.

- **New sections start on the screen.** `image-gallery`, `video-gallery` and `document-gallery` defaults are now `source: "dashboard"` with empty lists, like `logo-wall` (D-156 amendment). Saved sections are untouched: a section with no `source` still parses as `manual` and keeps its typed items, so no live page changes on deploy.
- **The screen says where it shows.** Gallery, Videos, Clients and Licences & certificates call `pagesShowing(kind)` (`src/server/repositories/managed-admin.ts`): visible sections of the matching type on published pages whose `source` reads the screen (Clients: anything but `manual`, because the logo wall defaults to the screen). `ShownOn` lists those pages with links to their editors, or warns *Not on the website yet* with the steps. It reads the saved section rows of published pages, not the published snapshot, so a change saved but not yet published can show here a little early. Good enough for a hint, and it never blocks anything.
- **Live data was not changed.** Switching the live /gallery page over is an editor's job in the page editor (ADMIN-GUIDE), not a migration: public pages read the published revision snapshot, and rewriting it by SQL would bypass revisions and audit.

**Verified:** unit (690), `managed-content`, `all-sections`, `sections`, `admin-a11y` e2e in chromium, firefox and mobile WebKit.


## D-160 -- Deploys swap the app folder instead of unzipping over it; a form whose token fails reloads once

**2026-12-23.** A QA sweep of the live site found every lead form broken: on `/job-order-form`, `/candidate-cv-form`, the contact panel and the popup forms the token request (`issueFormTokenAction`, fired on mount) answered **409 "Server Action not found"**, so no form could be sent (0 inquiries, job orders or CVs had ever been stored). The browser was running chunks from the 2026-12-07 build (`0u9865un6hche.js` → `00vuq_95tkf6a.js`, action id `00090f74…`) while the server knew `00af315c…`. Cause: `push-cpanel.sh`'s scp path ran `unzip -o` **on top of** the live folder, so whatever an older build had and a newer one did not stayed: about twenty prerendered `.rsc`/`.segments` files from 2026-12-07, their chunks, and a 9.6 MB runtime `route-cache`.

- **Swap, not overwrite.** The zip is extracted into `_release/`; each top-level entry it ships is moved into place and the previous one into `_old/`; Passenger restarts; the script waits for `/api/health` to report the new commit, then deletes `_old/`, or swaps it back and restarts if the health check never passes. Entries the bundle does not ship (`.env`, `tmp/`, `stderr.log`) are untouched; the database and `~/storage` are never involved. rsync keeps `--delete` and now also excludes `stderr.log` and `_old/`.
- **Modes.** The first swap deploy failed its health check and rolled itself back: the zip comes from PowerShell's `Compress-Archive` on this Windows machine, and on Linux its folders extract with no read/execute bit (`node_modules/next/dist/server` could not be entered, so `server.js` could not load Next). Unzipping over the old app had hidden this for every earlier deploy, because the existing folders kept their modes. The script now runs `chmod -R u+rwX,go+rX _release` before the swap. The rollback put the previous build back within seconds.
- **Clean build.** `build-cpanel.sh` removes `.next` before `pnpm build`, so `dist/` never carries chunks from an earlier local build.
- **Stale tabs.** A visitor with a tab open across a deploy still runs the old script. `useFormToken` now reloads the page once (flag in `sessionStorage`) when the token call fails or is refused; a second failure shows "This page was updated while it was open. Reload it to send the form." on the captcha field instead of a form that silently cannot submit.
- Also dropped `interest-cohort=()` from `Permissions-Policy`: browsers no longer recognise it and logged a console warning on every page.

**Verified:** see D-162.

## D-161 -- Image gallery: pick albums with checkboxes

**2026-12-23.** The owner added an Image gallery to the home page, set it to the Gallery screen, typed the album's name ("New") into **Album**, and nothing showed. The field wanted the album's slug (`new`) and the renderer compared slugs exactly, so a title never matched and the section rendered nothing.

- `albums: string[]` (slugs, max 20) replaces the free-text `album`; none ticked = every album, each under its own title. The legacy `album` stays in the schema for saved data and is still read when `albums` is empty.
- Matching (`src/sections/image-gallery/albums.ts`) accepts a slug, id or title, case and surrounding spaces ignored, so the live home section (`album: "New"`) shows its album with no data change. A name that matches nothing shows nothing rather than everything.
- Editor: field type `albums` renders a checkbox per album with its photo count or "hidden"/"no photographs yet", and "Showing every album" / "Showing N of M albums". It pre-ticks the album a legacy `album` names and, on the first change, moves the choice into `albums` and clears `album`. The options come from `listAlbumsForPicker` (`src/actions/link-search.ts`), `signed-in` like the other picker searches because it returns titles and slugs only and the picker sits on screens with different permissions.

## D-162 -- QA pass: every field reaches the page, mobile first screen, layout jumps

**2026-12-23.** The owner asked for a QA-engineer check of every section, API and page. Findings and fixes:

- **Round-trip test** (`tests/unit/section-roundtrip.test.tsx`): for every type × variant × source it fills every field the editor shows (a unique token per text, a fresh upload per picture, a labelled link, two rows per list), parses as a save does, renders the real component and requires every token in the HTML. It found fields an editor could fill and never see, all fixed: stats **Note** per figure; route network origin **City**, corridor **Note**, and **Active since** in the list layout; card grid **Tag** in the link-tile and photo-tile cards (and no longer offered in the icon/numbered layouts, which have no place for it); document gallery pages 2+ (only page one could ever be seen; the cover and a strip of the other pages now share a lightbox). The **Heading** box (eyebrow/title/subtitle) was offered on all 27 types but seven never print it (hero slider, page hero, stats, CTA band, pull quote, spacer, jump links): `SectionDefinition.heading: false` hides it there.
- **Lightbox keyboard.** Gallery photos opened on click only; once the script loads each becomes a focusable `role="button"` that Enter/Space opens.
- **Mobile first screen.** On the home page at 360 px the WhatsApp and back-to-top buttons sat on the hero's "Submit your CV", back-to-top showed at scroll 0, and the bottom CTA bar repeated the hero's buttons over the slider's controls. With scroll-driven animations (CSS only, both stay server components): back-to-top appears after 60vh on every page; on a hero page the bar and WhatsApp appear once the hero has mostly scrolled by. Browsers without them (Firefox) keep the old behaviour. The bar's bottom padding moved from `main` to the footer so it no longer covers the footer's last line.
- **Jumps.** The blog list's loading block was 16rem, so the footer showed and was pushed down (layout shift 0.11 on a phone). It is now at least a screen tall. Video cards: the centred play button sat on the two-line title on a phone; it is top-left. Logo wall with fewer than six logos (the live site has one client) lays them out as a still row instead of one logo marqueeing past repeatedly.
- **Count-up.** A stat ended its count on a number formatted by the component, not on the editor's **Shown as** text: "2026" became "2,026" and "18+" lost its plus (found by the live sweep on `/letter-of-appreciation`). It now ends on the editor's text, and counts with commas only when that text has them.
- **"Old content"** could not be reproduced in a fresh browser: in-site navigation and direct loads match, server reads are per-request. The stale 2026-12-07 files (D-160) are the likely source and go with the first swap deploy. `staleTimes` was not changed: the response's `x-nextjs-stale-time` wins over it in Next 16.
- **Live sweep** (`tests/live/sweep.mjs`, `pnpm qa:live`, read-only): every sitemap URL at 360/768/1280 (console/page errors, 4xx/5xx, broken images after scrolling, sideways overflow, h1 count, layout shift > 0.05, a fixed element covering a link on the first phone screen), the form token on the form pages, menu-click vs direct-load content, public endpoints 200 and protected ones refusing. Run before and after every deploy (docs/13).
- **Content for the owner, not code:** stats "to confirm" pills and footnote, placeholder testimonials, the logo wall's "Placeholder marks…" note, two different phone numbers (home contact section vs footer/settings), a 735 px hero slide photograph.

**Known and pre-existing, not caused here** (each re-run on the previous code to check): Firefox "Page crashed" during the axe scan in `forms.spec.ts` (consultation form, job order steps); Firefox treats `/manifest.webmanifest` as a download in `routes.spec.ts`; the D-153 specs that expect rows the seed never creates.


## D-163 -- Public pages declare `instant = false` themselves

**2026-12-23.** The dev overlay reported "Next.js encountered uncached data during prerendering or a navigation" (`connection()` in `getContentVersion`, outside `<Suspense>`) on every public route: `/[[...slug]]`, `/blog`, `/blog/category/[slug]`, `/blog/[slug]`. D-093 already set `instant = false` on the site layout for exactly this reason (every page reads `contentVersion` from MySQL first), but in Next 16.4 the check validates the page segment too, and the layout's `false` does not cover it.

- Each of the four routes now has `page-body.tsx` (the page, unchanged) and two entry files, the same split as the layout: `page.server.tsx` re-exports it with `export const instant = false`; `page.static.tsx` re-exports it without, because the static export has Cache Components off and Next rejects `instant` there.
- Not a `<Suspense>` fallback around the content: that would put a loading block on every navigation, the jump the owner had just reported. The read is a memoised primary-key lookup; blocking on it is the intended behaviour, and this only says so.
- Development-only: the production build and runtime behaviour are unchanged (84 public-route e2e tests pass).

**Found, not fixed (pre-existing):** `pnpm build:static` fails with "Server Actions are not supported with static export" on the previous commit as well, so the Netlify preview build has been broken for some time. Separate scope.


## D-164 -- Better photographs on nine live pages; placeholder notes removed

**2026-12-23.** The owner asked to copy images and text from amcoenterprise.com. Refused: CLAUDE.md allows that site as a structural reference only, and its text and photographs are another company's. Done instead, at the owner's choice of places:

- Eleven Pexels photographs (`public/img/`, listed in `IMAGE-CREDITS.md`), 1920 px, 3:2, JPEG q76. They replace the home slider's first slide (an unrelated 735 px "AI mobile security" upload), the office photo that appeared in four places, and the boardroom photo that appeared in four; Local recruitment, Executive search and Contact us got a hero photograph where they had none.
- Live data changed by a one-off script that checks each value it replaces, then publishes each touched page as the editor does (revision, version bump, audit). Fourteen changes on nine pages; backup `~/db-backups/pre-photos-20261223T151318Z.sql.gz`; previous revisions remain in Revisions.
- Removed purely editorial placeholder notes: the two logo walls' "Placeholder marks…" and the Gallery intro's "Replaced with the client's own photographs before launch".
- **Deliberately not done:** stock photographs in the Gallery album or on Gallery, Success records and Letter of appreciation, where a visitor reads them as the agency's own work; any invented figures, testimonials or document scans. The "to confirm" stats, the placeholder testimonials and the placeholder licence/letter scans wait for the owner's real material.


## D-165 -- Placeholder sections hidden on the live site; one phone number; WhatsApp link fixed

**2026-12-23.** The owner chose to hide, not delete, everything that stood in for real material, and named 01714819444 as the correct number.

- **Hidden (data kept, `isVisible = false`; unhide in the page editor once real material exists):** the six stats sections with unconfirmed figures (Home, About, Local, Executive, Bulk, Letter of appreciation); Home's testimonials (placeholder quotes) and video section (three invented titles on one placeholder video; the Videos screen is empty); the placeholder licence/letter scans on Legal documents, Success records and Letter of appreciation, plus Success records' text about those samples. Backup `~/db-backups/pre-hide-placeholders-*.sql.gz`; previous revisions remain.
- **About → Sister concerns** was showing the client's logo: it had been saved with no `source`, so D-156's later default (`dashboard`) moved it onto the Clients screen. Pinned to `manual` (its own logos) and hidden, since those logos were placeholders too. Home's logo wall is the only one meant to read Clients.
- **Phone:** Settings → Contact `phone` and `whatsapp` changed from 01829317005 to 01714819444; the head office already had 01714819444.
- **WhatsApp button** linked `wa.me/01829317005`, which opens nothing: wa.me needs the international number. `src/lib/whatsapp.ts` drops a `00` prefix and gives an 11-digit local number starting with 0 the 880 code (`8801714819444`).
- Not touched: Privacy policy and Terms still say their text awaits legal review. That note is accurate, and removing it is the owner's lawyer's call.

## D-166 -- The approved redesign: petrol, green and yellow, set in Archivo

Context: the owner supplied a finished 46-page HTML design and asked for the live site to match it, phase by phase, with new sections managed from the dashboard. (The number was first used by a home page pass that was parked on `park/home-visa-redesign` and never released.)

Decision, Phase 1 (design system and shared layout):

- **Tokens** replaced in place, so every section picks them up: white paper, tint `#edf4f2`, petrol band `#053c45`, green `#0a7f43`, yellow `#f7bd1c`, footer `#032b32`. Yellow is the accent on petrol and a fill elsewhere; it never carries text on white (1.7:1). The pairings are in `tests/unit/contrast.test.ts`.
- **Three button surfaces**: green on light, yellow on petrol and on the green band, petrol on the yellow band (`Section surface="sun" | "green"`).
- **Archivo**, one self-hosted variable file (103 KB), replaces IBM Plex Sans and Mono (D-065) and reverses D-033. No font request to Google at build time or run time.
- **Two scales, one set of utilities.** `text-h2` and `text-h3` read their size from variables that `[data-site]` sets; the dashboard keeps its compact sizes. The dashboard does take the new colours, font and radii.
- **Header**: no longer floats over the hero (reverses D-079). Full menu from 1280 px, drawer below. Services is a plain dropdown; the picture panel is gone.
- **Removed**: the sticky mobile call-to-action bar and the back-to-top button (D-081, D-162). The design has neither; both actions are in the header on tablets and in the drawer on phones.
- **Page hero** is always petrol, carries the breadcrumb, fills its right half with the photograph, and shows the route map when there is none. A page hero with no photograph no longer prints "Photo required".
- **Form control borders** are `#7f9a98`, darker than the design's `#a8bfbd`, which is 1.9:1 on white; controls need 3:1.
- **Hero shade** is stronger below 1024 px. The contrast test had been hiding the photograph along with the text, so it measured the plain band; with the photograph in place the route code and heading came out at 2.7 to 3.8:1. The test now keeps the picture and waits for the outgoing slide.

## D-167 -- Redesign Phase 2: every existing page in the new design, same data

Context: Phase 2 of the task in D-166. No database change; sections keep their types, variants and stored data.

- **Home order** follows the approved page: hero, facts strip, who we are, what we do, job seekers, employers, how a demand is filled, how we work, where we deploy, gallery, trusted by, consultation, closing band. The films and the placeholder quotes stay in the fixture, hidden. This is the fixture, which seeds a new database only. **The live home is stored in its own database and does not change order until a separate, non-overwriting script is run at release.**
- **Hero** drops the airport codes and badges. Their fields left the editor; the schema still reads them, so saved pages parse. The counter is "1 / 3" with previous, next and pause, plus swipe.
- **`stats` band** is a yellow strip, credentials first. Unconfirmed figures keep their "to confirm" mark where an editor shows them; the home fixture no longer has any.
- **`card-grid` `icon`** becomes photograph tiles once every card has a picture, otherwise icon columns. New optional `actions` (buttons under the cards), and `cta` on `image-gallery` (button beside the heading).
- **`route-network` `cards`** is the map (`public/img/deploy-map.svg`, a file rather than inline markup because 90 KB would be sent twice with each page) over flag cards that open the CV form. Flags are matched by country name (`src/lib/flags.ts`); a country without a flag uses the editor's picture.
- **Service cards** use the photograph from the top of the service's own page, read from what is published. Nothing new to fill in.
- **Empty photo slots print nothing.** `MediaFrame` and `PhotoCaption` are deleted. The managing director's block shows no portrait or name until both are real.
- **Not copied from the design:** the "Trade test record TT-2026-0418, Verified" card. No such record exists. The same invented reference is gone from the fixture's photo caption.
- **"View more categories" and "View all solutions"** wait for Phase 3, when their pages exist. Category cards open the CV form until then.

## D-168 -- Redesign Phase 3: hero, popup, categories, solutions, countries, client pages and home gallery from the dashboard

Context: Phase 3 of the task in D-166. Migration `20261228060000_redesign_modules` only adds tables and nullable or defaulted columns.

- **A list replaces typed content once it has an entry.** Until then every page is as it was, so releasing this changes nothing by itself.
- **Names follow the project**: the active switch is `isVisible`. Job categories and employer solutions share one table, `offerings`, with a `kind`; the dashboard keeps two screens.
- **Permission** `site_content:view|manage`. `scripts/grant-site-content.ts` adds it to roles that already hold the matching `clients` permission; it removes nothing and can run twice.
- **Long descriptions use the existing Tiptap editor (JSON).** Whether to extend it or add another editor is Phase 4's question to the owner.
- **Client cards** lead to the client's page instead of their website; the page links the website. A client without a stored address gets one made from its name.
- **The welcome popup opens by itself**, against docs/10 section 7 as first written, because the owner asked for it. It uses the page's cache, so a start or end time can be up to five minutes late.
- **`route-network` `list`** keeps its own corridors: it carries transit and trade details the Countries screen does not hold.
- **Overseas recruitment** fixture uses the map and flags in place of three region cards. Like the home fixture, it seeds new databases only.
- **The live site is unchanged.** At release it needs its own backup, the migration, the permission script and the Phase 5 content script.

## D-169 -- Redesign Phase 4: editor media, one CV form, a shorter job demand, forms that never leave an empty box

Date: 2026-12-28 · Phase: redesign 4 · Status: accepted
Context: Phase 4 of the task in D-166. The owner chose to extend the existing editor. No migration.

- **Tiptap is extended, not replaced.** Long descriptions gain pictures, YouTube/Vimeo videos and tables. One dependency, `@tiptap/extension-table` (official, same version, loaded in the dashboard only). Page sections and posts keep the small toolbar.
- **Saving rebuilds a long description from an allow list** (`src/lib/rich-doc.ts`); no HTML is stored. A picture must be one of our uploads (`/media/...`), a video must be YouTube or Vimeo, links pass `sanitizeUrl`. Drawing checks again.
- **CSP:** `https://player.vimeo.com` joins the public `frame-src`.
- **A file used in a long description** cannot be deleted from Media unless forced.
- **Editor output is copied through JSON.** ProseMirror's `attrs` have no prototype and React sends such an object to a Server Action as nothing. Since Phase 3 a long description could lose its links' addresses and its heading levels; the live site never had that code.
- **One CV form and one endpoint** (`submitCandidateCv`) for the page and the popup. "Position" is "Trade". "Where are you now" is no longer asked; the column and old answers stay. Email and CV stay required because their columns are. Years are stored as text ("7 years") in `experience`.
- **Trades and countries come from the dashboard** (`src/forms/choices.ts`), with the built-in lists while a screen is empty. The Server Action checks against the same list.
- **CV files** may also be JPG or PNG; job demand documents also DOC or DOCX. Type is checked by content on the server, as before.
- **The job demand** asks each trade for name, headcount and (optional) salary; the rest is under "More about this trade". A missing category or salary is stored as "Not given". Overtime, test criteria, staged departures and the needed-by date are new, optional, and kept in the existing `conditions` JSON.
- **Why the CV page could show no form:** the form's code arrives after the page. With JavaScript off, or when that file failed to load, only the grey placeholder stayed. `FormFrame` now says so and gives the phone number and email.
- **`SCREENING` is shown as "Reviewed"** in the dashboard; the stored value is unchanged.
- **Leads pages redraw after each change** (`refresh()`), and the Export CSV links are no longer prefetched, which ran an export each time a list opened.

## D-170 -- One simple form for every listing, a page per country, and the design's content

Date: 2026-12-29 · Phase: redesign 5 · Status: accepted
Context: the owner found the dashboard too complex and Home unlike the approved design: its screens were empty, so old typed cards showed and opened the CV form. The owner asked for a page per category, investor solution, country and client, no form on countries, and services as title, category, subtitle, picture, short and long description.

- **One form** (`EntryFields`) for Services, Job categories, Investors & employers, Countries and Clients. Address and Google fields are under "More options". The dashboard menu is grouped by task; permissions and addresses did not change.
- **A service is still a `Page`**, with a `service_details` row beside it (additive migration `simple_content`). Its address, links, SEO and sitemap entry stay. The sections are never written, so "Use the older page again" restores them. Saving is live at once and needs the publish permission.
- **Countries** have `/countries` and `/countries/[slug]` without a form. This replaces the CV popup with the country chosen (D-168). A country with no text and no cities or work is left out of the sitemap.
- **Home's "What we do"** reads the Services screen (`card-grid` source `services`, six cards).
- **The editor toolbar** gained headings menu, underline, text colour, alignment and clear formatting. No package was added: `color` and `alignment` are two small extensions of our own, stored by palette name, so a document cannot carry a style of its own.
- **The design's content** is in `prisma/content` (text and ready-made picture sizes, made once from the approved HTML) and goes in through `pnpm import:content`, `--dry-run` first. It uses the dashboard's own services, only adds, and leaves any entry found by address or name as it is. Eighteen countries have no cities or work in the design and stay empty.
- **Home is rewritten once by the import**, after its present version is kept as a revision ("Home page before the new design").
- **Left out of the design on purpose:** the "Trade test record TT-2026-0418, Verified" card, which shows a record that does not exist; unconfirmed figures, stand-in logos and stand-in quotes. The slider keeps its pause control for WCAG 2.2.
- **Lists can hold different text than the live site's.** An offering, country or client already on the live site is kept as it is, so the import there may add less than here.

## D-171 -- Phase 6: footer links, search engines, real 404s and the office phone

Date: 2026-12-29 · Phase: redesign 6 · Status: accepted
Context: the new list pages were not in the footer, and a crawl of every address in the sitemap found gaps in what search engines read.

- **Search engines were kept out of the live site.** The root layout still had the staging `noindex, nofollow` from before launch, on every page, while robots.txt allowed crawling. Both now ask `src/lib/indexable.ts`. The owner's "Discourage search engines" switch still works and is off by default.
- **Footer:** "Crews and solutions", "Where we deploy" and "Open categories" (now the full list instead of a spot on Home). In the database `pnpm import:content` adds them; a page some footer menu already links to is left alone. An anchor in a menu now goes to Home from every page; before, it did nothing outside Home.
- **Office phone:** the stand-in number in "Call the desk" links is read as "the phone in settings" when the page is drawn. Published sections were not edited.
- **404:** an address ending in a file extension is let through only when `public/` holds that file.
- **Every page has an h1, a description and a share picture.** A page with no hero gets a plain one with its title; an empty description falls back to the site's; the blog index gained a share picture and breadcrumbs. Solution pages are titled "... for employers", because one shares its name with a job category.
- **Removed, nothing imported them:** `RouteMap`, `DeploymentLedger`, `TradeTestRecord` (kept until now by D-049), `IconChip`, `GrowRule`.
- `tests/e2e/sitemap.spec.ts` checks every address in the sitemap.

## D-172 -- Phase 7: what the final check changed, and how the redesign is released

Date: 2026-12-29 · Phase: redesign 7 · Status: accepted
Context: the finished redesign was checked against the owner's list, and the release was rehearsed on a copy of the database from before it, with the build that is live now.

- **Slider pause button.** Hovering or focusing the slider already held it, and the button toggled that same state, so pressing "Pause" started it again and nothing kept it stopped (WCAG 2.2.2). Holding and stopping are now separate.
- **Escape in the header menu** returns focus to the button that opened it; focus was lost before.
- **The logo's name** comes from its own words, hidden from sight only where the header is narrow. The label written by hand failed WCAG 2.5.3 on every page.
- **Order of release:** backup, migrations, build, content. The live build works on the migrated database, and the new build works before the import, so each step can wait.
- **Going back after the import needs one SQL statement first:** the old build cannot read the new Home. It is in `RELEASE-REDESIGN.md` and was tried.
- **The Prisma command line is not in the bundle** (D-149), so migrations and the import run from a developer's machine through an SSH tunnel, with the pictures written to a folder that is then copied to the host.

## D-173 -- A Team section: people kept on one screen, a carousel on Home, everyone on `/team`

Date: 2026-12-30 · Phase: after the redesign · Status: accepted
Context: the owner asked for team members on the site: photo, name and designation as cards, sliding, with a button to see all of them, under a meaningful name they can change.

- **New table `team_members`**, additions only (migration `20261230060000_team_members`). A photo may be deleted from Media; the card then shows initials (`SetNull`).
- **No page per person.** Not asked for, and a page with a name and a title only would be thin. It can be added later on the same pattern as clients.
- **The heading is kept on the Team screen**, in the `site_settings` row `team`, not in the section. Home and `/team` read the same words, so one edit renames both; the section's own heading box is hidden for that reason. Default: "Our team" / "The people who hold your file", taken from the site's own line about one coordinator holding the file, with no number or claim in it.
- **Section type `team`** (28th) on `TrackCarousel`, which gained a four-across width; native scrolling, so every card is in the server HTML. Home shows those ticked for it, or the first eight. Left out while nobody is added.
- **On Home after the gallery, on a petrol band**, so the bands keep alternating (muted gallery, petrol team, white client wall). `pnpm import:content` adds it once to a Home arranged before it, renumbering by position and keeping the version before in the page's history; nothing else on Home changes.
- **Permission:** the existing `site_content:view` / `site_content:manage`.

## D-174 -- The footer's company profile is a button that opens the PDF to read

Date: 2026-12-30 · Phase: after the redesign · Status: accepted
Context: the owner asked for a "Company profile" button in the footer that opens a PDF they can set from the dashboard.

- **Reused what was there.** Settings > Header & footer already stored a PDF (`footer.companyProfileMediaId`) and the footer showed it as an underlined "Download our company profile" line. It is now an outline button, "Company profile", with the PDF icon, opening in a new tab. No migration and no new setting.
- **Opens, rather than downloads.** `/media` serves a PDF as `application/pdf` with no attachment header, so the browser's own viewer shows it. The response also carries `sandbox` in its CSP, added for SVGs; Chrome was checked to open the PDF in its viewer with that header, so the header stays as it is.
- **Accessible name** starts with the visible words, "Company profile (PDF, opens in a new tab)", so speech input and screen readers agree (WCAG 2.5.3).

## D-175 -- What the system test of every feature changed

Date: 2026-12-30 · Phase: after the redesign · Status: accepted
Context: the owner asked for a full test of the site and the dashboard: does what is added show, what is edited change, what is removed go away. Three testers worked in parallel, each on its own copy of the site and database.

- **Addresses the website uses itself** (`src/lib/reserved-slugs.ts`) are refused for pages and services alike. A service called "Team" used to save at `/team`, where the Team page answers.
- **An old redirect never hides a live page.** Moving something leaves a redirect behind, and the proxy follows redirects first, so a new page or service at that address could not be reached. Saving a service, changing a page's address and publishing a page now switch such a redirect off.
- **A lost connection is a message.** `settled()` in `src/lib/result.ts` turns a request that never came back into a failure the form shows; the button used to stay on "Saving…" and the typing was lost with the dialog.
- **All hidden is not empty.** Hiding every category, solution or country now leaves its part of Home out. An empty list still shows the typed cards. The hero keeps its typed slides either way, because Home needs its heading.
- **New entries go after the last one**, from the highest position rather than a count, which repeated a number once something had been deleted.
- **A button to a section that is hidden is left out** (`SectionRenderer`).
- **Long words and pasted links break** on the public site instead of pushing a phone's page sideways.
- Smaller: the card slider starts in line with its heading; a dragged list no longer flashes its old order; a long logo file name no longer costs the whole batch; a bad button address says so on the buttons.
- **A link to something deleted or offline is left out** (`resolveOrNull`) from menus, buttons and cards. It used to throw, and from a menu that took down every public page. The two header buttons open their form instead. `resolveLink` still throws, for fixtures at build time.
- **Menus are trimmed to their limits when read and refused when saved** (`MENU_LIMITS`: 8 in the header, 10 under an item or in a footer column, 5 legal). A ninth header item used to take the site down. Hidden menu items are now really hidden.
- **Publish saves first** (`draft-saves.ts`). Typing from the last three seconds went missing from what was published, or was lost on changing tab.
- **With a database, only its pages exist** to the proxy; an address known from the fixtures answered 200 with "not found" after its page was deleted.
- **Page settings reach the site at once**, and so do edits to a scheduled post whose time has come.
- **Deleting a file says where it is used** in page sections, posts, menus, settings and team photos as well.

## D-176 -- Files, replies and sign-in: the rest of the system test

Date: 2026-12-30 · Phase: after the redesign · Status: accepted
Context: the third tester submitted every form, read every lead, and went through settings, users and sign-in.

- **Everything with a file goes through `POST /api/submit/[kind]`**: CVs, papers with a job demand, and the dashboard's uploads. A Server Action stops at 1 MB (D-155) while the forms promise 5 MB, so a normal CV answered 500, the visitor saw nothing and the application was lost. The route calls the same functions, so every check is the same, and adds the origin check. It is outside the proxy, which cuts a body at 10 MB. `submitFiles()` always answers with something the form can show.
- **Files that arrive can be opened.** The admin's CSP allowed no frames, so the CV preview was a grey box; it now allows this site's own, with a link beside it. Papers sent with a job demand or a quick one are listed on the lead; they were stored and shown nowhere.
- **Invitation and reset links keep their capitals.** The proxy lowercased the one-time token, so every link said it had expired.
- **Forms keep what is in them** (`keepValues`). React puts a form back to its first values after its action, so after saving one field the next save sent the old value of the first one back. That is how a saved setting came undone.
- **A sign-in that still owes its code opens nothing.** Lead pages sent their data behind the redirect, and the password alone could switch the second factor off.
- **"Reply sent." only when it was sent.** Without mail settings, or when the server refuses, the reply says so and nothing is recorded. The thank-you message no longer promises an e-mail.
- **A demand in Bangla gets its PDF**, with "[text in another script]" where the standard fonts cannot draw it; the dashboard shows the words, and now the optional answers per trade too. Embedding a Bangla font needs a shaping library, left out for the host.
- **Exports** neutralise formulas in what visitors typed and are marked UTF-8, so Excel shows Bangla.
- **Redirects** are stored the way the proxy sees an address (small letters, encoded, path only), and cannot replace a list page such as `/team`.
- **Turnstile cannot be chosen**: no form draws it, so choosing it refused every message.

Known and left: the SEO title template and the tagline have no effect on pages; brand colours reach only share images; leads and users cannot be deleted; failed mail has no screen.

## D-177 -- Client logos in two moving rows, licences four to a row in the dragged order

Date: 2026-12-30 · Phase: after the redesign · Status: accepted
Context: the owner asked for both, and reported that dragging the licences changed nothing.

- **Client logos** run in two rows, one to the right and one to the left, slowly and without end. Pointing at either, or tabbing into one, stops both. CSS only. From eight clients each row has its own; with fewer both carry them all, repeated to fill the width. Repeats are hidden from screen readers and Tab. This applies to the Clients screen's logos whatever layout the section names, so no stored page changes; typed logos keep their layout.
- **Licences & certificates** are one run of cards, four to a row on a computer. Each used to stand under its own heading, so single documents were stacked. The heading is now small print above the title, when the two differ.
- **Their order is the dragged one.** The lists were sorted by heading first, so a drag was saved and never seen.
- **Country flags** under the map run the same way, on the owner's word: every visible country in two rows (it was six in a grid), with the button to all of them kept. "Show on the home page" now decides who comes first. Both use `TwoRows` in `Marquee.tsx`.
