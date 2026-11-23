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

**Without SSH**: upload zip via File Manager into `apps/site`, extract (overwrite), then press **Restart** in Setup Node.js App.

Keep the previous zip for one-click rollback.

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

## 10. Troubleshooting

| Symptom | Check |
|---|---|
| 503 / app not starting | Node version, startup file `server.js`, env vars missing (env.ts prints which), stderr log |
| Static assets 404 | `.next/static` and `public` copied into the bundle |
| DB "Too many connections" | lower `DB_CONNECTION_LIMIT`; check for multiple Passenger processes |
| Emails not sent | Settings → Email → Send test; host blocks outbound SMTP? use the host's own mail server |
| Uploaded files vanish after deploy | `STORAGE_DIR` must be outside the app folder |
| Slow first request | cold start — confirm the health cron is running |
