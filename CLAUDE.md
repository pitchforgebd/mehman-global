# CLAUDE.md — project rules (always loaded)

Corporate site + admin dashboard + section-based CMS for a Bangladesh recruitment/manpower agency.
Reference structure: amcoenterprise.com (structure only — never copy its text, logos, images or documents).

## Source of truth

`docs/` — start at `docs/README.md`. Current status: `docs/PROGRESS.md`. Decisions: `docs/DECISIONS.md`.
If code must differ from the docs, update the doc and add a DECISIONS entry in the same change.

## Stack (do not change without a DECISIONS entry)

Next.js 16 (App Router, `proxy.ts`, Cache Components, standalone output) · TypeScript strict · Tailwind v4 · MySQL + Prisma 7 (`prisma-client` generator + `@prisma/adapter-mariadb`) · Zod 4 · react-hook-form · Motion (`motion/react`, LazyMotion + `m`) · Phosphor icons (curated registry) · shadcn/ui (admin only) · Tiptap (admin, JSON storage) · nodemailer · pdf-lib · Vitest · Playwright.

## Non-negotiables

1. **Work phase by phase** (`docs/14-phases.md`). Start each phase in plan mode, get approval, implement, verify acceptance criteria, update PROGRESS, then STOP for review.
2. **Frontend first**: public UI reads only through `src/content` contract. UI never imports Prisma or `src/server/*` directly.
3. **Lite runtime for shared cPanel hosting**: no native runtime deps (no sharp/argon2/bcrypt/puppeteer), small client JS, cached public reads, `DB_CONNECTION_LIMIT` ≤ 5, no in-process timers.
4. **Security in every change**: every Server Action/route → `requireUser` → `requirePermission` → zod parse → service → audit → cache bump. No `dangerouslySetInnerHTML` (except escaped JSON-LD), no `$queryRawUnsafe`, private files only via permission-checked route.
5. **Design**: use the installed **`unslop` skill** for all UI work, plus `docs/09-design-system.md`. No gradients, glassmorphism, emoji icons, generic 3-card sameness, or AI-filler copy. Real numbers in HTML, motion only transform/opacity, respect reduced motion.
6. **SEO**: server-rendered content, one h1, metadata + JSON-LD per `docs/08-seo.md`, alt text required.
7. **Quality gate** before saying a task is done: `typecheck`, `lint`, `test`, `build` pass; check 360/768/1280 px; keyboard works; no browser console errors.

## Commands (verified in Phase 0)

Package manager: **pnpm 12.16.1**. Node: **22.x on the host**, >=22.12 enforced by `engines`.

- dev: `pnpm dev`
- typecheck: `pnpm typecheck`
- lint: `pnpm lint` (`pnpm lint:fix` to autofix)
- test: `pnpm test` / e2e: `pnpm test:e2e`
- build: `pnpm build`
- all gates at once: `pnpm verify` (typecheck -> lint -> test -> build)
- db: `pnpm db:migrate` (dev) / `pnpm db:deploy` (prod) / `pnpm db:seed` / `pnpm db:generate` / `pnpm db:studio`
- deploy bundle: `bash deploy/build-cpanel.sh` then `bash deploy/push-cpanel.sh`

Host setup and the measurements to record: `docs/HOST-CHECKLIST.md`.

**Do not run `prisma@latest` or `typescript@latest`** — see DECISIONS D-009 and D-010. Versions are pinned exactly; `.npmrc` sets `save-exact=true`.

## When unsure

Ask one precise question instead of guessing on anything that affects data, security, URLs, or deployment. For pure UI polish choices, decide using the unslop skill and note it in PROGRESS.
