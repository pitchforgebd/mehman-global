# Operations

For whoever maintains the production server day to day — not a repeat of
`13-deployment-cpanel.md` (first-time setup, `.htaccess`, cron jobs, the
full release checklist all live there) but the things that document still
leaves unwritten: what to do when a deploy goes wrong, how to rotate a
secret without breaking anything, and the one launch-day step nothing else
names. Read `13-deployment-cpanel.md` and `HOST-CHECKLIST.md` first if you
have not deployed this app before — this document assumes you have.

## 1. Deploy

`deploy/build-cpanel.sh` then `deploy/push-cpanel.sh` — see `13 §3-4` for
what each does and the exact commands. The one thing worth repeating here:
**keep every zip `build-cpanel.sh` produces**, not just the most recent.
Section 2 below depends on having at least the previous one.

## 2. Rollback

A bad deploy is rare but not impossible — a migration that behaves
differently against real data than it did in testing, or a regression
nothing caught. The previous zip is the fix:

1. **Stop writes if the bad deploy already changed data**: if the broken
   release ran a database migration, decide whether rolling the *code* back
   is enough, or whether the migration itself needs reversing too (see
   §2.1 below) before anything else.
2. **Re-deploy the previous zip** — upload it the same way `13 §4`
   describes a normal deploy, overwriting the current `apps/site/`
   contents, then restart (`touch tmp/restart.txt` over SSH, or the
   **Restart** button in Setup Node.js App without one).
3. **Confirm**: run the same smoke checks `13 §8` step 5 lists (home, a
   service page, blog post, contact form, admin login, `/api/health`).
4. **Note it**: a line in `PROGRESS.md` or wherever your team tracks
   incidents — what broke, what the rollback fixed, and whether the bad
   release's cause was found.

### 2.1 Reversing a migration

Prisma migrations are not automatically reversible. If the bad release's
migration needs undoing:

- If the migration only added things (a new column, table, or index) and
  nothing since has written data into them, it is usually safe to leave the
  schema change in place and just roll the *code* back — a column the old
  code doesn't know about does no harm sitting there.
- If the migration altered or dropped something the old code expects to
  exist, restore the database from the most recent backup (§3) taken
  *before* the bad migration ran, then redeploy the previous code zip.
  There is no safe shortcut here: a hand-written "undo" migration risks
  losing whatever data was written in between.

## 3. Backups

The cron job in `13 §7` takes a daily `mysqldump`, gzipped, kept 14 days.
Two things to do beyond having that cron job running:

- **Actually test a restore, on staging, not production** — periodically,
  not just once. `docs/16-qa-checklist.md`'s own Operations section asks
  for this and this project's Phase 10 QA pass could not do it (no
  production host existed yet to test against) — it is the first thing to
  do once one does.
- **Pull a copy off-server weekly.** The cron's own 14-day local retention
  does not survive the server itself being lost. Download the latest
  `~/storage/backups/db-*.sql.gz` somewhere else — a laptop, a cloud
  bucket, anywhere that isn't the same host.

## 4. Secrets rotation

Every secret lives in **Setup Node.js App → Environment variables**, never
in git (`scripts/check-staged-secrets.mjs` refuses to let `.env` itself be
committed). What rotating each one actually costs:

| Variable | What it protects | Cost of rotating it |
|---|---|---|
| `SESSION_SECRET` | Signs the anti-spam form token (not the session cookie itself, which is a random database-backed token — see `src/server/auth/session.ts`) | Any public form already open in a visitor's browser at the moment of rotation fails its next submit with a generic error; reloading the page fixes it. No account is signed out. |
| `APP_ENCRYPTION_KEY` | Encrypts the SMTP password, the Turnstile secret, and TOTP (2FA) secrets at rest (`07 §9`) | **Breaks decryption of everything already encrypted with the old key.** After rotating, re-enter the SMTP password and Turnstile secret in Settings → Email / Integrations, and every account with 2FA enabled must disable and re-enable it. Rotate only when there is a real reason to (a suspected leak), not routinely. |
| `CRON_SECRET` | Authenticates cPanel's cron jobs to `/api/cron/*` | Update the `x-cron-secret` header in every cron job's command (`13 §7`) in the same change — a cron still using the old value will fail silently until you do. |
| `IP_HASH_SALT` | Salts the hashed IP addresses used for rate-limiting and lockout | Resets rate-limit/lockout history tied to IP (a currently-locked-out IP is no longer recognised as the same one). No data loss, no account impact. |
| `DATABASE_URL` / `DB_*` | Database credentials | Standard credential rotation — update the env vars and restart; no application-level cost beyond the restart itself. |

None of these need a code change to rotate — only the environment
variable and, where the table above says so, a small amount of manual
follow-up.

## 5. Monitoring

- **Cron jobs**: cPanel's own cron log, or check the timestamps the
  `cleanup`/`retention` jobs leave behind (`13 §7`).
- **Uptime**: `/api/health` returns `200` with a real `SELECT 1` against
  the database, or `503` if that fails — point an external uptime service
  at it (UptimeRobot or similar; this project does not run its own).
- **Errors**: Passenger's own error log (Setup Node.js App → Logs, or
  `~/apps/site/stderr.log` depending on the host) is the only error log
  this app writes today — there is no external error-tracking service
  wired in. `docs/14` leaves that as the owner's call, not a requirement.

## 6. Going live

Beyond `13`'s own release checklist (CI green, backup taken, migration
run, bundle deployed, smoke-tested), two things only matter on the day the
site actually goes public:

1. **Turn off "discourage search engines"** — Settings → SEO → Robots &
   Sitemap, the `discourageIndexing` switch. Everything before launch
   should have it on; launch day is the one time it must be off. This is
   the literal last step, after the smoke test, not before.
2. **Run the content-QA script** (`pnpm check:content`) against whatever
   real content exists by this point, and clear what it finds. It reports,
   it does not fail a build, so nothing stops you from launching with
   markers still present — but nothing should be launched with one left by
   accident either.

What this document does **not** cover, because it needs the owner's own
hands-on access and has not happened yet: provisioning the actual
production Node app, database, SSL and `.htaccess` on the real host; DNS;
SPF/DKIM/DMARC; creating real admin accounts; submitting the live sitemap
to Search Console and Bing. `HOST-CHECKLIST.md` is the walkthrough for
that session.
