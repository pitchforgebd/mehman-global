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
