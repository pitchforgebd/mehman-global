# 07 — Security, Authentication & RBAC

Target: OWASP ASVS Level 2 controls that are relevant to this app, OWASP Top 10 covered. Security work happens in every phase, not only in hardening.

## 1. Threat model (short)

| Asset | Threat | Main controls |
|---|---|---|
| Admin accounts | Credential stuffing, brute force, phishing | scrypt, rate limits + lockout, 2FA (TOTP), session hardening |
| Candidate CVs (PII) | Public exposure, enumeration | Private storage outside web root, permission-checked download, random IDs, retention cleanup |
| Site content | Defacement via XSS / privilege abuse | RBAC on every action, JSON rich text with whitelist renderer, audit log, revisions |
| Forms | Spam, abuse, email injection | Honeypot, time-trap, captcha, rate limit, zod validation, nodemailer |
| Uploads | Malware/HTML/SVG script upload | Type whitelist + magic bytes, re-encoded images, SVG sandbox CSP, `nosniff` |
| SMTP / API secrets | Leakage from DB dump | AES-256-GCM encryption at rest with env key |
| Server | Resource exhaustion on shared host | Rate limits, upload size caps, pagination, timeouts |

## 2. Authentication

- **Password hashing**: `node:crypto` `scrypt`, params `N=32768, r=8, p=3, keylen=64, maxmem=64MiB`, 16-byte random salt. Stored as `scrypt$32768$8$3$<salt b64>$<hash b64>`. Verify with `timingSafeEqual`. Rehash on login when params change.
- **Password policy**: min 12 chars, max 128, reject top-10k common passwords (bundled list, server-side), reject passwords containing the email local-part. No composition rules beyond that (NIST 800-63B).
- **Login flow**: email + password → (if 2FA enabled) `/admin/login/2fa` with TOTP or recovery code → session created.
- **Generic errors**: "Invalid email or password" for every failure; same response time (always run a hash compare against a dummy hash for unknown users).
- **Lockout**: per account: 5 failures → 15-minute lock, doubling up to 24 h; per IP: 20 attempts / 15 min. Every failure logged in AuditLog (`auth.login_failed`, hashed IP).
- **2FA**: TOTP (otplib, 30 s step, ±1 window), QR via `qrcode`; 10 single-use recovery codes (shown once, stored hashed). Settings can **enforce 2FA** for selected roles (default: Super Admin, Admin).
- **Password reset**: request always answers "If the account exists, we've sent an email". Token: 32 random bytes, stored as SHA-256, single use, 30-minute expiry; on success all sessions of the user are revoked.
- **Invites**: same token mechanics, 72 h expiry, user sets own password.

## 3. Sessions

- Cookie name `__Host-sid` (requires `Secure`, `Path=/`, no `Domain`), `HttpOnly`, `SameSite=Lax`.
- Token: 32 random bytes (base64url). DB stores only `sha256(token)`.
- **Idle timeout** 2 h (sliding: `lastSeenAt` updated at most once per 5 min), **absolute timeout** 12 h; "remember me" → absolute 14 days, idle 3 days. Values configurable in Security settings.
- New session on login (no fixation); session invalidated on password change, role change, 2FA reset, suspension.
- Profile page lists active sessions (device, last seen, approximate location not stored) with "sign out" per session and "sign out everywhere else".

## 4. Authorization (RBAC)

### Permission keys

```
dashboard:view
pages:view pages:create pages:edit pages:publish pages:delete
posts:view posts:create posts:edit posts:publish posts:delete
taxonomy:manage
menus:manage
media:view media:upload media:upload_svg media:delete
gallery:view gallery:manage videos:view videos:manage clients:view clients:manage
company_documents:view company_documents:manage
site_content:view site_content:manage   (hero slides, welcome popup, job categories, employer solutions, countries)
documents:view documents:manage documents:delete   (office spreadsheets; not in the Viewer role)
documents:view documents:manage documents:delete   (office spreadsheets; not in the Viewer role)
leads.inquiry:view leads.inquiry:manage
leads.job_order:view leads.job_order:manage
leads.candidate:view leads.candidate:manage
leads:export
seo:manage redirects:manage
settings:view settings:manage settings.email:manage settings.integrations:manage settings.security:manage
users:view users:manage roles:manage
audit:view
system:maintenance
```

### Default roles

| Role | Permissions |
|---|---|
| **Super Admin** (system, locked) | all |
| **Admin** | all except `roles:manage`, `settings.security:manage`, `system:maintenance` |
| **Editor** | dashboard, pages (view/create/edit/publish), posts (all but delete), taxonomy, menus, media (view/upload), site_content |
| **SEO Manager** | dashboard, pages:view, posts:view, seo:manage, redirects:manage, media:view |
| **Recruiter / HR** | dashboard, leads.* view+manage, leads:export, media:view |
| **Viewer** | dashboard:view + all `:view` permissions except users/audit |

### Enforcement

- `src/server/auth/guards.ts`: `getCurrentUser()` (cached per request with React `cache()`), `requireUser()`, `requirePermission(key)`, `can(user, key)`.
- **Every** Server Action, route handler, and admin page loader calls the guard. `proxy.ts` only does an optimistic cookie-exists redirect — never trusted for authorization.
- Object-level checks: e.g. a Recruiter can download a CV only through `/api/files/[id]` which checks `leads.candidate:view`.
- Users cannot escalate: can't assign a role with permissions they don't have; can't edit own role; last Super Admin protected.

## 5. Input, output & request integrity

- **Validation**: every action/handler parses input with zod (`strict()` objects, string max lengths, enums). Reject unknown fields.
- **Output**: React escaping; rich text via whitelist renderer; JSON-LD serialised with `<` → `<`.
- **URLs**: `sanitizeUrl()` allows `http:`, `https:`, `mailto:`, `tel:`; internal redirects (`?next=`) must be relative paths starting with `/` and not `//`.
- **CSRF**: Server Actions have Next's built-in Origin/Host check (keep `serverActions.allowedOrigins` minimal). Mutating route handlers (if any) verify `Origin` equals `APP_URL` and require `Content-Type: application/json`.
- **SQL**: Prisma only; `$queryRawUnsafe` banned by lint rule.
- **Mass assignment**: services map validated input to explicit Prisma fields — never spread request bodies into `data`.
- **Error handling**: production responses never include stack traces or Prisma messages; log server-side with a request id.

## 6. Rate limiting (MySQL-backed, fixed window)

| Key | Limit |
|---|---|
| `login:ip` | 20 / 15 min |
| `login:account` | handled by lockout |
| `reset:ip` / `reset:email` | 5 / h, 3 / h |
| `form:<type>:ip` | 5 / 10 min (contact, consultation), 3 / 10 min (job order, CV) |
| `upload:user` | 60 / 10 min |
| `api:files:user` | 120 / 10 min |

Implementation: atomic `INSERT … ON DUPLICATE KEY UPDATE` via tagged `$executeRaw`; daily cron deletes expired windows. IP from `x-forwarded-for` first hop **only if** behind the host's proxy (verify header behaviour on the actual host in Phase 0; fall back to the socket address). IPs are stored only as `sha256(ip + IP_HASH_SALT)`.

## 7. Uploads

- Max size: images 8 MB (before browser compression), documents 10 MB, CVs 5 MB, job-order attachments 3 × 5 MB.
- Whitelists — public media: `image/webp, image/jpeg, image/png, image/avif, image/svg+xml (permission media:upload_svg), application/pdf`. CVs: `pdf, doc, docx`. Attachments: `pdf, jpg, png`.
- Check **magic bytes** (own small sniffing util) — never trust the browser MIME or extension.
- Random stored filenames; original name kept only in DB.
- Public media served by `/api/media/[...path]` with `X-Content-Type-Options: nosniff`, correct `Content-Type`, long immutable cache. SVG responses additionally get `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`.
- Private files stored in `STORAGE_DIR/private`, served only by `/api/files/[id]` after permission check, with `Content-Disposition: attachment` (inline only for PDF preview to authorised admins), `Cache-Control: private, no-store`.
- Editors are instructed (help text) to redact personal data on demand letters before upload.

## 8. Security headers (set in `proxy.ts`)

All responses:

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload   (enable preload only after HTTPS is confirmed everywhere)
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Cross-Origin-Opener-Policy: same-origin
X-Frame-Options: SAMEORIGIN     (public routes — the admin live preview iframes the site)
X-Frame-Options: DENY           (admin routes)
```

**CSP — two profiles** (trade-off documented in DECISIONS):

- **Public site** (cached/static HTML cannot carry per-request nonces):
  `default-src 'self'; script-src 'self' 'unsafe-inline' <analytics hosts if enabled> https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://i.ytimg.com <analytics pixels>; frame-src https://www.youtube-nocookie.com https://www.google.com https://challenges.cloudflare.com; connect-src 'self' <analytics>; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests`
  Integration hosts are added automatically only when the corresponding ID is set in settings.
- **Admin** (dynamic): nonce-based `script-src 'self' 'nonce-<n>' 'strict-dynamic'`, `frame-ancestors 'none'`, no third-party scripts at all.

## 9. Secrets & config

- `.env` never committed; `.env.example` documents every variable.
- `APP_ENCRYPTION_KEY` encrypts: SMTP password, Turnstile secret, TOTP secrets. Format `v1:<iv b64>:<tag b64>:<ciphertext b64>` to allow key rotation later.
- Settings API never returns decrypted secrets to the browser — the form shows "•••• set" and only accepts a new value.

## 10. Privacy & data retention

- Consent checkbox on all lead forms linking to Privacy Policy.
- CV retention setting (default 24 months) → daily cron deletes expired candidate files and anonymises the record.
- Spam-marked leads deleted after 30 days.
- Audit log retention 365 days; sessions/tokens pruned daily.

## 11. Operational security

- `npm audit --omit=dev` (or `pnpm audit`) in CI — fail on high/critical.
- Lockfile committed; exact versions.
- Admin URL stays `/admin` (no security by obscurity) but `robots.txt` disallows and all admin responses send `X-Robots-Tag: noindex, nofollow`.
- Maintenance mode returns 503 with `Retry-After` for public routes; logged-in admins bypass.
- Backups: see `13`.
