# 06 — Admin Dashboard

Base path: `/admin`. Always `noindex`, excluded from sitemap, disallowed in robots.txt.
Navigation items are shown only if the user has the required permission (and every server action re-checks — UI hiding is not security).

## 1. Information architecture

```
/admin/login · /admin/login/2fa · /admin/forgot-password · /admin/reset-password/[token] · /admin/accept-invite/[token]

/admin                          Dashboard (overview)
├── Content
│   ├── /admin/pages            Pages list → /admin/pages/[id] (section editor, SEO, settings, revisions)
│   ├── /admin/services         Service order, icons, summaries (shortcut over service pages)
│   ├── /admin/posts            Blog posts → /admin/posts/[id]
│   ├── /admin/posts/categories · /admin/posts/tags
│   ├── /admin/menus            Menu manager (header, footer-services, footer-quick)
│   └── /admin/media            Media library
├── Leads
│   ├── /admin/leads/inquiries      Contact / consultation / quick demand
│   ├── /admin/leads/job-orders     Employer job orders → detail with items, PDF, timeline
│   └── /admin/leads/candidates     CV applications → detail with CV preview/download, status pipeline
├── SEO
│   ├── /admin/seo                  SEO overview (health score, issues list)
│   ├── /admin/seo/defaults         Title template, default meta, default OG, organisation schema
│   ├── /admin/seo/redirects        Redirect manager (+ CSV import/export)
│   ├── /admin/seo/404              404 monitor → "create redirect"
│   └── /admin/seo/robots-sitemap   robots rules, sitemap options, verification codes, IndexNow, llms.txt
├── Settings
│   ├── /admin/settings/general     Site name, tagline, licence line, timezone, date format
│   ├── /admin/settings/branding    Logo (light/dark), favicon, app icon, default OG image, brand colours (validated)
│   ├── /admin/settings/contact     Phones, emails, HQ address, offices (repeatable), business hours, map
│   ├── /admin/settings/social      Social profiles
│   ├── /admin/settings/header-footer  Header CTAs, footer text, company profile PDF + QR, copyright, sticky bar
│   ├── /admin/settings/popups      Popup forms texts and options
│   ├── /admin/settings/forms       Recipient emails per form, auto-reply texts, dropdown options, captcha provider, CV retention
│   ├── /admin/settings/email       SMTP (host, port, secure, user, password, from name/email, reply-to) + "Send test email" + email log
│   ├── /admin/settings/integrations GA4 ID, GTM ID, Meta Pixel ID, Search Console/Bing verification, Turnstile keys
│   ├── /admin/settings/security    2FA enforcement per role, session timeouts, password policy, allowed upload types
│   └── /admin/settings/maintenance Maintenance mode + message (admins bypass)
├── Users & Access
│   ├── /admin/users            Users list, invite, suspend, reset 2FA, force logout
│   ├── /admin/roles            Roles + permission matrix
│   └── /admin/audit-log        Filterable audit trail
└── /admin/profile              Own profile, password, 2FA setup, active sessions
```

## 2. Dashboard home (overview)

Cards (each permission-aware):

- **Leads this week**: inquiries, job orders (with total requested headcount), candidates — with 8-week SVG sparkline.
- **Needs attention**: NEW leads older than 24 h, failed emails, pages with unpublished changes, SEO issues count, 404s with ≥ 10 hits.
- **Recent activity**: last 10 audit events.
- **Content status**: published/draft counts, last publish time.
- **Quick actions**: New post, Edit home page, View site, Export leads.

## 3. Module specs

### Pages

- List: title, path, template, status pill, last updated by/when, "changed since publish" marker; search + filter by status/template.
- Create: title → auto slug (editable, uniqueness check live) → template → optional "duplicate from" existing page.
- Editor: see `04 §5`. Home page and system pages (contact, forms, blog index) cannot be deleted, only edited.

### Media library

- Grid + list views, folders, search by name/alt, filter by type, "unused" filter.
- Upload: drag & drop, multiple; browser-side resize & WebP conversion with progress (see `11`); alt text prompt.
- Detail drawer: preview, alt, caption, dimensions, size, where-used list (pages/posts/settings), replace file (keeps ID), copy URL, delete (blocked if in use, unless forced by Admin).

### Menus

- Tree editor (dnd-kit), max depth 2; item = label + LinkValue (page/post/url/anchor/popup/none) + optional icon + description; visibility toggle; live preview of the header.

### Leads (all three types)

- Table: date, name/company, key fields, status, assignee; filters (status, date range, service/position/country); full-text search on name/email/company.
- Detail: all submitted fields, attachments (download via permission-checked route), status changer, assignee, notes timeline (`LeadActivity`), "reply by email" (uses SMTP, logged), mark as spam.
- Job order detail: item table with total quantity, conditions grid, **download PDF**, regenerate PDF.
- Candidate detail: inline PDF preview (iframe of protected route), status pipeline buttons, rating 1–5.
- **Export CSV** (permission `leads:export`) — respects current filters; logs an audit entry.

### Users & roles

- Invite by email (role preselected) → invite link valid 72 h.
- Role editor: permission matrix grouped by module with "select all in module"; Super Admin role read-only; cannot remove the last Super Admin; cannot edit own role.
- Force logout = delete all sessions of user.

### Audit log

- Filters: user, action, entity, date. Read-only, no delete from UI.

## 4. Admin UX rules

- Layout: collapsible sidebar (icons + labels), top bar with search (`Cmd/Ctrl+K` command palette: jump to page/post/setting), user menu, "View site".
- Every list: server-side pagination, sort, filters in URL query (shareable), empty state with a clear next action, skeleton loading.
- Every form: inline validation (same zod schema as server), disabled submit while pending, success/error toast, `Cmd/Ctrl+S` to save, unsaved-changes guard.
- Destructive actions: confirm dialog naming the object; type-to-confirm for deleting users/roles/pages.
- Dates shown in site timezone (settings) with relative time on hover.
- Responsive down to 768 px (tablet); phones get read-only friendly views for leads.
- Keyboard accessible, visible focus, WCAG 2.2 AA contrast.
- Visual style: calm, dense, neutral; same type families as the site; no gradients, no glass, no decorative illustrations. Charts: thin lines, one accent colour.

## 5. Implementation notes

- Admin pages are Server Components that fetch through repositories with `requirePermission()`; forms are client components posting to Server Actions.
- Server Actions live in `src/actions/<module>.ts`, each exported action wrapped by `createAction({ permission, schema, handler })` which enforces auth → permission → validation → audit → typed result.
- Tables use TanStack Table in manual mode with URL state.
- After content mutations: `bumpContentVersion()` + `updateTag()`.
