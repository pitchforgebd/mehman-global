# PROGRESS

Update at the end of every phase (and when pausing mid-phase). Newest notes on top within each phase.

| Phase | Status | Started | Completed | Reviewer sign-off |
|---|---|---|---|---|
| 0 — Foundation & walking skeleton | ✅ Done (host deploy deferred by owner — see D-019) | 2026-11-23 | 2026-11-23 | Owner, 2026-11-23 |
| 1 — Design system & UI foundation | ⬜ | | | |
| 2 — Section library & content contract | ⬜ | | | |
| 3 — Public pages (frontend complete) | ⬜ | | | |
| 4 — Database, data layer & seed | ⬜ | | | |
| 5 — Auth, RBAC & security core | ⬜ | | | |
| 6 — Admin shell, dashboard, users & media | ⬜ | | | |
| 7 — CMS: pages, sections, menus, blog | ⬜ | | | |
| 8 — Forms backend, leads & email | ⬜ | | | |
| 9 — Site settings & SEO module | ⬜ | | | |
| 10 — Hardening, performance & QA | ⬜ | | | |
| 11 — Production launch & handover | ⬜ | | | |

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

<!-- Copy the block above for each phase as it starts -->
