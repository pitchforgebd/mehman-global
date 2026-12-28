# Project Docs — Recruitment Agency Website (reference: amcoenterprise.com)

This folder is the single source of truth for building the website, the admin dashboard and the CMS.
Every phase of work must follow these documents. If code and docs disagree, fix one of them in the same PR and log the decision in `DECISIONS.md`.

## Reading order

| # | File | What it answers |
|---|---|---|
| 00 | [00-project-brief.md](00-project-brief.md) | What we are building, for whom, constraints, non-goals |
| 01 | [01-architecture.md](01-architecture.md) | System architecture, folder structure, data flow, rendering model |
| 02 | [02-tech-stack.md](02-tech-stack.md) | Exact libraries, versions, why, and what we rejected |
| 03 | [03-sitemap-and-pages.md](03-sitemap-and-pages.md) | Every route, menu structure, and the section list of every page |
| 04 | [04-cms-and-sections.md](04-cms-and-sections.md) | Section-based CMS, section registry, editor generation, draft/publish |
| 05 | [05-database-schema.md](05-database-schema.md) | Full Prisma schema (MySQL) and indexing rules |
| 06 | [06-admin-dashboard.md](06-admin-dashboard.md) | Dashboard modules, screens and admin UX rules |
| 07 | [07-security-auth-rbac.md](07-security-auth-rbac.md) | Auth, sessions, 2FA, roles/permissions, security controls |
| 08 | [08-seo.md](08-seo.md) | Technical SEO + the SEO feature set in the dashboard |
| 09 | [09-design-system.md](09-design-system.md) | Unslop design direction, tokens, components, motion, icons |
| 10 | [10-forms-email-leads.md](10-forms-email-leads.md) | All forms, SMTP, email templates, PDF, lead inbox |
| 11 | [11-media-storage.md](11-media-storage.md) | Uploads, image variants, private files, media library |
| 12 | [12-performance-caching.md](12-performance-caching.md) | Keeping it lite on shared hosting, caching, budgets |
| 13 | [13-deployment-cpanel.md](13-deployment-cpanel.md) | Build + deploy to cPanel (Passenger), cron, backups |
| – | [RELEASE-REDESIGN.md](RELEASE-REDESIGN.md) | Putting the 2026 redesign live, step by step, and going back |
| 14 | [14-phases.md](14-phases.md) | Phase-by-phase roadmap with acceptance criteria |
| 15 | [15-coding-standards-testing.md](15-coding-standards-testing.md) | Code conventions, testing, CI |
| 16 | [16-qa-checklist.md](16-qa-checklist.md) | Release checklist: functional, security, SEO, perf, a11y |
| — | [PROGRESS.md](PROGRESS.md) | Live phase tracker (update after every phase) |
| — | [DECISIONS.md](DECISIONS.md) | Architecture decision log (ADR-lite) |

## Golden rules (short version)

1. **Frontend first, backend second.** Public pages are built against a typed content contract with fixture data; the database later plugs in behind the same interface. No UI rewrite when the backend lands.
2. **Every page is dynamic.** Pages, sections, menus, settings, SEO — all editable from the dashboard.
3. **Lite runtime.** Shared cPanel hosting: zero native runtime dependencies, small client JS, cached reads, few DB connections.
4. **Security is not a phase.** Validation, authorization and safe output from the first line of backend code.
5. **Unslop design.** No generic "AI template" look. Use the installed `unslop` skill plus `09-design-system.md` for every UI task.
6. **Phase gates.** Finish a phase, pass its acceptance criteria, update `PROGRESS.md`, then stop for review.
