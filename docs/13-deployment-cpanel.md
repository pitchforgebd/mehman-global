# 13 — Deployment on cPanel Shared Hosting

Runtime: cPanel **Setup Node.js App** (CloudLinux Node.js Selector, Phusion Passenger) running the Next.js **standalone** server.

## 1. Host prerequisites (check in Phase 0)

- [ ] "Setup Node.js App" exists; Node **≥ 20.9** available (prefer 22).
- [ ] SSH or Terminal access (strongly preferred). Without it, deploy by zip upload + File Manager.
- [ ] MySQL 8 / MariaDB ≥ 10.6; you can create DB + user; note `max_user_connections`.
- [ ] Remote MySQL allowed from your IP (for running Prisma migrations from local/CI) — or run migrations over SSH.
- [ ] AutoSSL active for the domain.
- [ ] Cron jobs available.
- [ ] Resource limits (LVE): RAM, entry processes, CPU — record in `DECISIONS.md`.
- [ ] Outbound SMTP allowed (some hosts block port 587/465 to external servers — test).

## 2. One-time server setup

1. **Database**: cPanel → MySQL Databases → create DB `cpuser_site`, user `cpuser_site`, strong password, grant ALL on that DB. Charset utf8mb4.
2. **Folders** (outside `public_html`):
   ```
   /home/<cpuser>/apps/site/        # app root (standalone bundle)
   /home/<cpuser>/storage/          # STORAGE_DIR (media, private, backups, tmp) — chmod 750
   ```
3. **Node app**: Setup Node.js App → Create Application
   - Node version: 22.x (or highest ≥ 20.9)
   - Application mode: Production
   - Application root: `apps/site`
   - Application URL: the domain
   - Application startup file: `server.js`
   - Environment variables: everything from `.env.example` (see `01 §7`) + `PORT` is provided by Passenger, `HOSTNAME=0.0.0.0` not needed under Passenger.
4. **SSL**: AutoSSL; then enable HTTPS redirect (below).
5. **DNS email auth**: SPF, DKIM (cPanel → Email Deliverability), DMARC `p=quarantine` once mail works — required for form emails to land in inboxes.

## 3. Build (local machine or GitHub Actions — never on the server)

```bash
# deploy/build-cpanel.sh (outline)
set -euo pipefail
pnpm install --frozen-lockfile
pnpm prisma generate
pnpm typecheck && pnpm lint && pnpm test
pnpm build                                  # next build (output: "standalone")

rm -rf dist && mkdir -p dist
cp -r .next/standalone/. dist/
mkdir -p dist/.next && cp -r .next/static dist/.next/static
cp -r public dist/public
# Fail if any native module slipped into the runtime bundle
if find dist/node_modules -name "*.node" | grep -q .; then echo "Native module found in runtime bundle"; exit 1; fi
(cd dist && zip -qr ../site-$(date +%Y%m%d-%H%M).zip .)
```

Because runtime deps are pure JS (see `02 §6`), the bundle built on macOS/Windows/Linux runs on the Linux host. CI (ubuntu-latest) is still the recommended builder.

## 4. Deploy

**With SSH (preferred)**

```bash
rsync -az --delete --exclude '.env' dist/ <cpuser>@host:~/apps/site/
ssh <cpuser>@host 'touch ~/apps/site/tmp/restart.txt'      # Passenger restart
```

**Without rsync, with SSH** (this host): `bash deploy/push-cpanel.sh` copies the zip up, extracts it into `apps/site/_release/`, swaps each top-level entry of the bundle into place (the previous ones go to `_old/`), restarts Passenger, waits for `/api/health` to report the new commit, then deletes `_old/`. If the health check fails it swaps `_old/` back and restarts. **Never extract a new zip on top of the running app** (D-160): files an older build had and the new one does not stay behind, and stale prerendered `.rsc` payloads plus old chunks made every lead form call a Server Action the new server no longer had.

**Without SSH**: upload the zip via File Manager, extract it into an **empty** folder, then rename the old `.next`, `node_modules`, `server.js` etc. away and move the new ones in (same swap as above), then press **Restart** in Setup Node.js App.

Keep the previous zip for one-click rollback.

**After every deploy**: `BASE_URL=https://<domain> pnpm qa:live` (read-only sweep: every sitemap page at 360/768/1280, form token, endpoints).

## 5. Database migrations

- Development: `prisma migrate dev`.
- Production: `prisma migrate deploy` run **from local/CI** with `DATABASE_URL` pointing to the host (Remote MySQL whitelisted IP), or over SSH from a checkout that includes `prisma/` and the CLI.
- Fallback (no remote access, no SSH): generate SQL with `prisma migrate diff --from-… --to-schema-datamodel … --script > migration.sql` and import with phpMyAdmin. Record which method is used.
- Always back up the DB before migrating (§8).
- First deploy: `prisma db seed` (creates roles, first Super Admin — password printed once, change on first login).

## 6. `.htaccess` (domain document root)

cPanel writes Passenger directives into the `.htaccess` of the app URL's document root. Add **above** them:

```apache
# Force HTTPS + canonical host (choose www or non-www and keep it consistent with APP_URL)
RewriteEngine On
RewriteCond %{HTTPS} !=on
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
RewriteCond %{HTTP_HOST} ^www\.(.+)$ [NC]
RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]

# Compression for anything Apache serves directly
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml
</IfModule>

# Never serve dotfiles
<FilesMatch "^\.">
  Require all denied
</FilesMatch>
```

Do not edit the `# DO NOT REMOVE. CLOUDLINUX PASSENGER CONFIGURATION` block by hand.

## 7. Cron jobs (cPanel → Cron Jobs)

All call protected endpoints: `curl -fsS -H "x-cron-secret: $CRON_SECRET" https://domain/api/cron/<job> > /dev/null`

| Schedule | Job | Does |
|---|---|---|
| `*/5 * * * *` | `emails` | send queued/retry emails |
| `*/5 * * * *` | `health` (just `curl https://domain/api/health`) | keeps one process warm |
| `*/5 * * * *` | `scheduled-posts` | bump content version if a scheduled post went live |
| `15 3 * * *` | `cleanup` | prune sessions, tokens, rate limits, tmp files, old revisions, 404 noise, spam leads |
| `30 3 * * *` | `retention` | CV retention / anonymisation |
| `0 2 * * *` | backup (shell, not HTTP) | `mysqldump` → gzip → `~/storage/backups/db-YYYYMMDD.sql.gz`, keep 14 days |

Backup cron command example (credentials in `~/.my.cnf` with chmod 600):

```bash
mysqldump --single-transaction --quick cpuser_site | gzip > ~/storage/backups/db-$(date +\%Y\%m\%d).sql.gz && find ~/storage/backups -name 'db-*.sql.gz' -mtime +14 -delete
```

Also enable cPanel's own backups if offered, and periodically download backups off-server (weekly).

## 8. Release checklist

1. CI green (typecheck, lint, unit, build, e2e smoke).
2. DB backup taken.
3. `prisma migrate deploy`.
4. Upload bundle, restart.
5. Smoke test: home, a service page, blog post, contact form submit (test mode), admin login, media URL, `/sitemap.xml`, `/robots.txt`, `/api/health`.
6. Check Passenger error log in cPanel (Setup Node.js App → logs / `~/apps/site/stderr.log` depending on host).
7. Tag the release in git (`vX.Y.Z`) and update `PROGRESS.md`.

## 9. Environments

- **Local**: `CONTENT_SOURCE=fixtures` in Phases 1–3, then `database` with a local MySQL (Docker or native).
- **Staging**: subdomain (e.g. `staging.domain`) as a second Node app + separate DB; "discourage search engines" ON; HTTP basic auth via `.htaccess` optional.
- **Production**: main domain.
- **Netlify preview**: the public site only, on fixtures — see section 10.

## 10. Netlify — the frontend preview

**This is not the production target.** Production is cPanel, as the rest of this
document describes, and nothing in section 1–8 changes. Netlify exists so the
public site can be shown to the client from a URL before the host is set up.

What it runs is the same application with **`DEPLOY_PROFILE=preview`** (D-082):
fixtures, no database, no secrets. `src/env.ts` does not ask for the backend
group on that profile, and `src/server/db.ts` names the variable it wants if
anything ever tries to reach a database.

### Setting it up

1. Connect the repository in Netlify. The build command, publish directory,
   Node version and the preview environment all come from `netlify.toml` — no
   settings need to be typed into the UI except one.
2. **Set `APP_URL`** in *Site configuration → Environment variables*, with no
   trailing slash, e.g. `https://mehman-global.netlify.app`. It is deliberately
   not in `netlify.toml`: every canonical and Open Graph URL is built from it,
   so a value committed to the repo would stamp the production URL onto every
   branch and pull-request preview.
3. Deploy. The Next.js adapter installs itself; it is **not pinned**, on
   Netlify's own advice, so adapter security fixes arrive without a commit.

### What differs from cPanel

| | cPanel (production) | Netlify (preview) |
|---|---|---|
| Output | `output: "standalone"`, Passenger runs `server.js` | the ordinary `.next`, served by the adapter |
| Profile | `full` — every variable required | `preview` — public site only |
| Content | `database` from Phase 4 | `fixtures`, always |
| `/api/health` | 200/503 on a real `SELECT 1` | 200 with `db: "skipped"` — reporting a preview as *down* would be false |
| Security headers | `proxy.ts`, per request | `proxy.ts` **and** `netlify.toml` |

`next.config.ts` drops `output: "standalone"` when `NETLIFY=true`, which is set
by Netlify's build image and by nothing else.

### Two things to check on the first deploy

- **Headers.** Netlify maps Next middleware onto Edge Functions, and its
  documentation does not mention Next 16's renamed `proxy.ts` at all. The
  headers are therefore declared in `netlify.toml` as well. Confirm with
  `curl -I` that `x-content-type-options`, `referrer-policy`,
  `permissions-policy` and `x-robots-tag` are present.
- **The soft 404.** `proxy.ts` rewrites unknown paths so they answer a real 404
  (D-059), and the first render in a fresh process answers 200 before the route
  is warm. On a long-lived Passenger worker that happens once per deploy; on
  serverless it can happen once per cold instance. Check
  `curl -o /dev/null -w "%{http_code}" <site>/this-does-not-exist` twice. The
  site is `noindex` until Phase 11 either way, so nothing is at stake for search
  yet — but it must be fixed before the robots flag flips.

### The drag-and-drop zip

`pnpm build:static` produces `deploy/mehman-static.zip`, which you drop on
Netlify under *Sites to Add new site to Deploy manually*. No Git, no build on
their side.

```
pnpm build:static https://your-site.netlify.app
```

The URL can also come from `APP_URL`, but only in a shell where
`VAR=value command` means something -- PowerShell rejects that outright, so the
argument is the form to document.

**The URL is required and is baked in.** A static site cannot read an
environment variable afterwards, so every canonical, Open Graph and share URL
is fixed at build time. The script refuses to run without it.

#### What a dropped zip costs

Netlify runs no build for a manual upload, so no adapter runs and nothing can
execute per request. `output: "export"` is the only option, and three things
do not survive it:

| Dropped | Why, and what happens instead |
|---|---|
| `/api/health` | A health check cannot be a static file. The route is named `route.server.ts` and `pageExtensions` leaves it out of this build entirely |
| `robots.ts`, `sitemap.ts` | Next matches metadata routes **by filename**, so `pageExtensions` cannot exclude them, and the export demands `export const dynamic` which `cacheComponents` forbids. The build script moves both aside for the duration of the build and writes a preview `robots.txt` that disallows everything -- which is what a copy of the site should say anyway |
| `?page=2` on the blog | A query string is runtime data. The exported blog and category pages render the first page. With four posts and nine to a page there is no second page to lose |

Cache Components is off in this build. It is a server-runtime feature and an
export has no server; every page is baked at build time, which is what the
caching was for.

Two things are **better** than the server builds. An unknown path returns a
real 404 immediately, because Netlify serves `404.html` with a 404 status --
there is no cold-start request that answers 200 first (D-059). And the
`_styleguide` route does not ship at all, rather than relying on an environment
variable to 404 it.

#### Checking the zip before you upload it

Build it, serve `out/` with any static file server, then confirm: the home page
renders, `/this-does-not-exist` is a 404, `robots.txt` says `Disallow: /`, and
the canonical tag in `about-us.html` names the host you passed as `APP_URL`.

## 11. Troubleshooting

| Symptom | Check |
|---|---|
| 503 / app not starting | Node version, startup file `server.js`, env vars missing (env.ts prints which), stderr log |
| Static assets 404 | `.next/static` and `public` copied into the bundle |
| DB "Too many connections" | lower `DB_CONNECTION_LIMIT`; check for multiple Passenger processes |
| Emails not sent | Settings → Email → Send test; host blocks outbound SMTP? use the host's own mail server |
| Uploaded files vanish after deploy | `STORAGE_DIR` must be outside the app folder |
| Slow first request | cold start — confirm the health cron is running |
