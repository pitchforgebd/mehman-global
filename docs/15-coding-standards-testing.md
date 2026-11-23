# 15 — Coding Standards & Testing

## 1. TypeScript

- `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`.
- No `any` (use `unknown` + narrowing). No non-null `!` except in tests.
- Types derive from zod: `type X = z.infer<typeof xSchema>` — don't duplicate shapes by hand.
- Discriminated unions for variants (`LinkValue`, section envelopes, results).

## 2. Next.js conventions

- Server Components by default; `"use client"` only for interactivity, kept at leaf level.
- `import "server-only"` in every `src/server/**` file; `import "client-only"` in browser-only utilities (image resizing worker).
- Params/searchParams/cookies/headers are async in Next 16 — always `await`.
- Data mutations through Server Actions created with `createAction()`; no ad-hoc `fetch('/api/...')` from admin UI.
- `proxy.ts` stays thin: headers, normalisation, optimistic auth redirect. No DB calls in proxy.
- Cache: public loaders `"use cache"` + `cacheTag` + version arg; never cache anything that reads cookies/session.

## 3. Structure & naming

- Files: `kebab-case.ts(x)`; components `PascalCase` exports; one component per file for public components.
- Server actions: verbs — `publishPage`, `updateSiteSettings`. Repositories: `getX`, `listX`. Services: nouns + verbs — `pageService.publish()`.
- Max ~250 lines per file as a guideline; split by responsibility.
- No barrel files in `src/server` (avoid accidental client bundling).

## 4. Error handling

- Services return `Result<T>`; actions convert to `{ ok, data } | { ok: false, error, fieldErrors }`.
- User-facing messages are human and specific ("This slug is already used by 'Gallery'."), never raw errors.
- Unexpected errors: log with request id, return generic message; Next `error.tsx` boundaries for UI.

## 5. Styling

- Tailwind utilities with design tokens only — no arbitrary colours (`text-[#…]`) outside `globals.css`.
- Component variants with a tiny `cva`-style helper (or `tailwind-variants`), class merging with `tailwind-merge`.
- No inline `style` except for CSS variables (e.g. runtime brand colours) and computed dimensions.

## 6. Accessibility in code

- Interactive elements are native (`button`, `a`, `input`) or Radix-based; no `div onClick`.
- Every icon-only button has `aria-label`.
- Images require `alt` at the type level (`MediaImage` prop is required; `decorative` flag for `alt=""`).

## 7. Testing strategy

| Layer | Tool | What |
|---|---|---|
| Unit | Vitest | zod schemas (sections, settings, forms), LinkValue resolver, RichText renderer (XSS cases), sanitizeUrl, scrypt helpers, token hashing, AES-GCM, rate limiter logic, RBAC `can()`, SEO checks, JSON-LD builders, slug utils, redirect loop detection |
| Integration | Vitest + test MySQL (Docker in CI) | services against a real DB: publish flow, revisions, lead creation, email queue |
| E2E | Playwright | public routes crawl, popups, forms (happy + errors), admin login/2FA, edit-publish flow, permissions (forbidden UI + direct action calls), file download protection |
| A11y | axe-core in Playwright | key public pages + admin forms |
| Perf | Lighthouse CI (optional) | key templates on PRs |

Coverage goals: 100% for schemas and security utilities, ≥ 80% for services.

## 8. Git & CI

- Branch per phase: `phase/03-public-pages`; PR into `main` with the phase checklist.
- Conventional commits: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `security`.
- CI on every PR: install → `typecheck` → `lint` → `test` → `build` → native-module scan → bundle budget check → e2e smoke.
- Pre-commit: lint-staged (eslint --fix, prettier) + typecheck on staged TS (fast mode).

## 9. Lint rules worth adding

- `no-restricted-syntax` for `$queryRawUnsafe`, `$executeRawUnsafe`, `dangerouslySetInnerHTML` (allow-list the JSON-LD component via eslint-disable with reason).
- `no-restricted-imports`: `@/generated/prisma` and `@/server/*` from client components / `src/components/site/**`; `lucide-react` banned; `motion/react` `motion` export discouraged in favour of `m` + `LazyMotion`.
- `@typescript-eslint/no-floating-promises`, `consistent-type-imports`.
