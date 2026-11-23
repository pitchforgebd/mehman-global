# 00 — Project Brief

## 1. What we are building

A corporate website + admin dashboard + section-based CMS for a **Bangladesh-based overseas & local recruitment / manpower agency**.
The page structure, menu and section inventory mirror the reference site **https://amcoenterprise.com** (analysed in `03-sitemap-and-pages.md`).
Design, copy, images, logos and documents are **the client's own** — we replicate structure, never AMCO's content or branding.

## 2. Audiences

| Audience | What they need |
|---|---|
| Employers / clients (GCC, Malaysia, local) | Trust signals (licence, certificates, demand letters, appreciation letters), service clarity, fast way to submit a manpower demand (Job Order) |
| Job seekers / candidates | Open categories, how the process works, a simple CV submission |
| Partners / investors | Group structure, sister concerns, global presence |
| Internal team (admin) | Edit every page section by section, manage leads (contacts, job orders, CVs), SEO, settings, users |

## 3. Hard requirements (from the owner)

- Next.js (App Router) + **TypeScript**.
- **MySQL** database, **Prisma** ORM.
- Hosted on **shared hosting with cPanel** → runtime must stay lite.
- **Full security** (see `07`).
- **Modern, professional, unslop design** — must not look AI-generated. Fully responsive. Framer Motion (`motion` package) animations. Beautiful, consistent icons.
- **Frontend first, then backend.**
- **Professional dashboard** with:
  - CMS: every page editable **section by section**.
  - All pages dynamic.
  - Menu like the reference site (editable).
  - Site settings: logo, favicon, OG image, contact info, social, header/footer content, etc. (A–Z).
  - **SMTP** settings + email sending.
  - **Role management** (RBAC).
  - **Separate SEO module** + complete technical SEO.
- Bug-free, error-free, delivered **phase by phase**.

## 4. Success criteria

- All reference pages exist with equivalent sections, editable in the CMS.
- Lighthouse (mobile) ≥ 95 for Performance, Accessibility, Best Practices, SEO on Home, a Service page, Blog post, Contact.
- Core Web Vitals targets: LCP < 2.5 s, CLS < 0.1, INP < 200 ms on a mid-range Android over 4G.
- Zero TypeScript errors, zero ESLint errors, all tests green, production build succeeds.
- Passes the security checklist in `16-qa-checklist.md`.
- Non-technical editor can change any section text/image, reorder sections, publish, and see it live within seconds.
- Runs within typical shared-hosting limits (≈1 GB RAM, ≤ 10 MySQL connections, Passenger process management).

## 5. Non-goals (v1)

- Multi-language (bn/en). Architecture stays i18n-ready (no hard-coded strings in sections), but only English ships.
- Candidate login portal / job board with applications tracking for candidates.
- Online payments.
- Multi-tenant / multi-site.
- Real-time features (websockets).

## 6. Improvements over the reference (keep structure, fix quality)

The reference has issues we must **not** reproduce:

- Counters render `0+` in HTML (values only appear via JS) → we render real numbers server-side and animate visually.
- Many CTAs and "Read More" buttons link to `#` → every CTA must have a real destination (validated in CMS).
- Duplicate URLs for the same service (`/hospitality-facility-management` and `-2`) → one canonical URL per page; redirects manager for legacy paths.
- Typos ("Nubmer", "Chanber", "How It Work?"), empty sections (an "Overview" heading with no body), mismatched FAQ answers → CMS validation (required fields) + QA checklist.
- Gallery tiles with identical captions, blog list without thumbnails/excerpts → meaningful captions, alt text required, proper blog cards.
- Job Order form is one very long page → same fields, delivered as a clear multi-step form with a review step.
