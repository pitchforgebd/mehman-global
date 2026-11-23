# 02 — Tech Stack

> Versions: use the **latest stable** of each major listed below at the time Phase 0 starts, then pin exact versions in `package.json` (no `^`). Record actual versions in `DECISIONS.md`.

## 1. Core

| Concern | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16** (App Router, Turbopack) | `proxy.ts` replaces `middleware.ts` and runs on Node.js. `revalidateTag(tag, profile)` needs a second argument; `updateTag()` for read-your-writes in Server Actions. Params/cookies/headers are async. |
| Language | **TypeScript** (strict) | `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes` |
| Runtime | **Node.js ≥ 20.9** (prefer 22 LTS if the host offers it) | Must match cPanel "Setup Node.js App" options |
| UI | **React 19.2** | Server Components by default |
| Styling | **Tailwind CSS v4** | Tokens in `@theme` (CSS-first config). No CSS-in-JS. |
| Database | **MySQL 8 / MariaDB 10.6+** | utf8mb4, InnoDB |
| ORM | **Prisma 7** with `prisma-client` generator + **`@prisma/adapter-mariadb`** | Rust-free client → no native query engine binary on the server. Datasource URL lives in `prisma.config.ts`. The MariaDB adapter works with MySQL too. |
| Validation | **Zod 4** | One schema per form/section/settings group, shared client + server |
| Forms (client) | **react-hook-form** + `@hookform/resolvers/zod` |  |
| Animation | **Motion** (`motion` package — the renamed Framer Motion) | `LazyMotion`, `domAnimation` and `MotionConfig` import from `motion/react`; the `m` components import from **`motion/react-m`** (D-023). See the Phase 1 bundle measurement in PROGRESS before adding more motion. |
| Icons | **Phosphor Icons** (`@phosphor-icons/react`) | Server components import from `@phosphor-icons/react/dist/ssr`. Curated registry only (see `09`). |
| Fonts | `next/font/google` (self-hosted at build) | No runtime calls to Google |

## 2. Admin / CMS

| Concern | Choice | Notes |
|---|---|---|
| Primitives | **shadcn/ui** (copied source, Radix-based) restyled with our tokens | Admin only; public site uses its own components |
| Tables | **TanStack Table v8** | Server-side pagination/sort/filter |
| Drag & drop | **dnd-kit** | Section ordering, menu tree, gallery ordering |
| Rich text | **Tiptap** (StarterKit + Link + Heading levels 2–4 + lists + blockquote) | Store **JSON**, render with our own whitelist renderer (no HTML injection) |
| Toasts | **sonner** |  |
| Dates | **date-fns** |  |
| Charts (dashboard) | Hand-built SVG sparklines/bars | Avoid heavy chart libs |

## 3. Backend services (all pure JavaScript — zero native runtime deps)

| Concern | Choice | Notes |
|---|---|---|
| Password hashing | **`node:crypto` scrypt** | OWASP-accepted params: `N=2^17, r=8, p=1` (128 MiB) is too heavy for shared hosting → use `N=2^15, r=8, p=3` (32 MiB) with `maxmem` set. Format: `scrypt$N$r$p$salt$hash`. Upgrade-on-login if params change. |
| Sessions | Custom DB sessions | 32-byte random token in cookie, **SHA-256 hash** stored in DB |
| TOTP 2FA | **otplib** (+ `qrcode` for setup QR) | Secrets encrypted with AES-256-GCM |
| Email | **nodemailer** | SMTP settings from DB (encrypted password) |
| PDF (Job Order) | **pdf-lib** | Pure JS; no headless browser |
| Image metadata | **image-size** | Validate dimensions server-side |
| Image resizing | **In the admin's browser** (canvas → WebP) before upload | Keeps `sharp` off the server (see `11`) |
| OG image fallback | `next/og` `ImageResponse` | WASM, cached; only used when a page has no OG image |
| Captcha | Cloudflare **Turnstile** (optional) + built-in **signed math challenge** + honeypot + time-trap | Provider chosen in settings |
| YouTube | `lite-youtube-embed` pattern (own component) | Iframe loads only on click |

## 4. Tooling

| Concern | Choice |
|---|---|
| Package manager | **pnpm** (or npm if the user prefers — decide in Phase 0, one lockfile only) |
| Lint | ESLint (flat config) + `eslint-config-next` + `typescript-eslint` |
| Format | Prettier + `prettier-plugin-tailwindcss` |
| Unit tests | **Vitest** |
| E2E | **Playwright** (Chromium + WebKit mobile viewport) |
| A11y in tests | `@axe-core/playwright` |
| CI | GitHub Actions: install → typecheck → lint → unit → build → e2e (smoke) |
| Git hooks | `lefthook` or `simple-git-hooks` + `lint-staged` |

## 5. Rejected (and why)

| Rejected | Reason |
|---|---|
| `sharp` at runtime | Native binary; build-OS mismatch issues on cPanel; memory-heavy on shared hosting. Resizing happens in the browser instead. |
| `argon2` / `bcrypt` native packages | Native binaries. `node:crypto` scrypt is built in. |
| Puppeteer for PDFs | Impossible/too heavy on shared hosting. |
| Redis / queues | Not available on shared hosting. Rate limits and email retries use MySQL + cron. |
| `isomorphic-dompurify` | Pulls `jsdom` (heavy). We store rich text as JSON and render through a whitelist instead. |
| Lucide icons | Visually the most common "AI template" icon set — conflicts with unslop goal. |
| Page builders (Puck, Builder.io) | Too heavy, too free-form; we want structured, validated sections. |
| Auth.js / better-auth | Extra abstraction and weight; our needs (credentials + 2FA + RBAC) are small and fully specified in `07`. |
| `next lint` | Removed in Next 16; use ESLint CLI directly. |

## 6. Native-dependency policy

- **Runtime `dependencies` must be pure JS/WASM.** Build-time native tools (Tailwind's oxide, lightningcss, Turbopack, Prisma CLI schema engine) are fine because they never ship in `.next/standalone`.
- CI step: after build, scan `.next/standalone/node_modules` for `*.node` files and fail if any exist.
