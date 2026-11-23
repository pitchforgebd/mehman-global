# 16 — QA & Release Checklist

Copy into `PROGRESS.md` at Phase 10 and tick each item with evidence (test name, screenshot, link).

## Functional — public

- [ ] Every route in `03 §1` returns 200 with correct content; unknown routes 404; redirects behave (301/302/410).
- [ ] Header menu, Services panel, mobile drawer, CTAs, sticky bar, popups (open via button and URL hash).
- [ ] Hero slider: controls, keyboard, pauses, reduced motion = no autoplay.
- [ ] Stats show real numbers in HTML (view-source).
- [ ] Gallery & document lightboxes: keyboard, swipe, close returns focus.
- [ ] Video play loads iframe only after click; map loads lazily.
- [ ] Blog: pagination, category filter, TOC links, related posts, share links.
- [ ] No CTA points to `#`; no placeholder text/numbers remain.

## Forms & email

- [ ] All 6 forms: happy path, every validation error, consent required.
- [ ] Spam: honeypot, too-fast submission, captcha fail, rate limit → rejected gracefully.
- [ ] Files: wrong type, renamed executable, > size limit, forged MIME → rejected.
- [ ] Job Order: multi-row items, totals, review step, reference number, PDF correct (open it), client + admin emails received with PDF.
- [ ] Emails render in Gmail (web + Android) and Outlook; SPF/DKIM pass (check headers).
- [ ] SMTP down → lead saved, email retried by cron, visible in email log.

## Admin & CMS

- [ ] Each role sees only permitted modules; direct action calls without permission fail.
- [ ] Edit every section type, reorder, hide, duplicate, delete; publish; revision restore; preview.
- [ ] Slug change creates redirect; deleting media in use is blocked.
- [ ] Menus editing reflects on site; settings (logo, favicon, OG, contacts, offices, social, footer) reflect on site.
- [ ] Leads: filters, status, notes, assign, reply email, CSV export, protected downloads.
- [ ] Users: invite, accept, suspend, force logout, 2FA reset; last Super Admin protection.

## Security

- [ ] Headers on public and admin routes as in `07 §8`; CSP has no violations in console.
- [ ] Cookies: `__Host-sid`, HttpOnly, Secure, SameSite=Lax; session rotation on login.
- [ ] Lockout and rate limits verified.
- [ ] 2FA enforced for configured roles.
- [ ] Password reset tokens single-use and expiring; generic responses.
- [ ] XSS attempts in every text field and rich text (script tags, `javascript:` links, SVG upload payloads) render inert.
- [ ] Private files inaccessible without auth (incognito direct URL).
- [ ] Secrets not returned to browser (inspect settings payloads).
- [ ] `pnpm audit` no high/critical; no native modules in bundle.
- [ ] Admin `noindex` header + robots disallow.

## SEO

- [ ] Sitemap lists all published pages/posts only; robots correct; staging switch works.
- [ ] Each page: title, description, canonical, OG/Twitter tags, one h1, JSON-LD valid.
- [ ] Rich Results Test: Organization, Breadcrumb, FAQ, BlogPosting pass.
- [ ] 404 monitor logs and redirect creation works.
- [ ] All images have alt; OG images 1200×630.

## Performance

- [ ] Lighthouse mobile ≥ 95 (Perf, A11y, BP, SEO) on Home, Service, Blog post, Contact, Gallery.
- [ ] CWV lab: LCP < 2.5 s, CLS < 0.1, TBT low; JS budgets met.
- [ ] Cached page TTFB on host < 300 ms; cold start acceptable with health cron.

## Accessibility (WCAG 2.2 AA)

- [ ] axe: 0 violations on key pages and admin forms.
- [ ] Keyboard-only full journey: navigate menu, open popup, submit form, use gallery.
- [ ] Screen reader spot check (NVDA + Firefox, VoiceOver + Safari iOS).
- [ ] Contrast, focus visibility, target sizes, reduced motion.

## Cross-browser / devices

- [ ] Chrome, Edge, Firefox, Safari (macOS), Safari iOS, Chrome Android, Samsung Internet.
- [ ] Widths: 360, 390, 414, 768, 1024, 1280, 1440, 1920.
- [ ] Long content edge cases: long titles, 1 vs 30 job-order rows, empty lists, missing optional images.

## Operations

- [ ] Cron jobs running (check logs/timestamps).
- [ ] Backup created and **restore tested** on staging.
- [ ] Rollback procedure tested once.
- [ ] Health endpoint monitored (uptime service).
