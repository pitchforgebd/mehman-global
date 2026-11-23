# Host Checklist — cPanel staging & production

Companion to `13-deployment-cpanel.md`. Work top to bottom; write every measured
value into `DECISIONS.md` (entries D-016…D-022 are reserved for them).

The point of doing this in Phase 0 rather than at launch is that four of these
checks can invalidate design decisions in later phases. They are marked **⚠ blocking**.

---

## 1. Information to collect first

| What | Value | Where it is used |
|---|---|---|
| SSH host / user / port |  | `deploy/.deploy.env` |
| cPanel username (`<cpuser>`) |  | all paths below |
| Staging subdomain |  | `APP_URL` on staging |
| Production domain |  | `APP_URL`, `.htaccess` canonical host |
| DB name / user / password |  | env vars, **never** committed |

---

## 2. Prerequisites (docs/13 section 1)

- [ ] "Setup Node.js App" exists in cPanel
- [ ] Node **22.x** available (minimum 20.19 — Prisma 7 requires `^20.19 || ^22.12 || >=24`)
- [ ] SSH / Terminal access works
- [ ] MySQL 8 or MariaDB ≥ 10.6; you can create a database and user
- [ ] AutoSSL active for the domain
- [ ] Cron jobs available
- [ ] **⚠ blocking** Outbound SMTP on 587 and 465 reachable
- [ ] Remote MySQL allowed from your IP (optional — SSH migrations are preferred)

---

## 3. One-time setup (docs/13 section 2)

- [ ] Database created, charset `utf8mb4`, collation `utf8mb4_unicode_ci`, user granted ALL
- [ ] `/home/<cpuser>/apps/site` created (app root)
- [ ] `/home/<cpuser>/storage` created, `chmod 750` — **outside** `public_html` so uploads survive deploys
- [ ] `/home/<cpuser>/storage/{media,private,backups,tmp}` created
- [ ] Node app created: Node 22.x · Production · app root `apps/site` · startup file `server.js` · URL = staging subdomain
- [ ] Every variable from `.env.example` entered in the app's Environment variables panel
      (`STORAGE_DIR=/home/<cpuser>/storage`, `CONTENT_SOURCE=fixtures` for now, fresh 32-byte secrets)
- [ ] `.htaccess`: contents of `deploy/htaccess.example` pasted **above** the CloudLinux Passenger block
- [ ] AutoSSL issued; HTTPS redirect confirmed
- [ ] SPF, DKIM (cPanel → Email Deliverability) configured; DMARC `p=quarantine` once mail is proven

---

## 4. Deploy

```bash
cp deploy/.deploy.env.example deploy/.deploy.env   # then fill it in
bash deploy/build-cpanel.sh
bash deploy/push-cpanel.sh
```

Then, over SSH from the app root:

```bash
cd ~/apps/site
npx prisma migrate deploy
npx prisma db seed
```

- [ ] Bundle transferred, Passenger restarted (`tmp/restart.txt`)
- [ ] `https://<staging>/` returns 200 over HTTPS
- [ ] `https://<staging>/api/health` returns `{"ok":true,"db":"up"}`
- [ ] `content_version` table contains one row

---

## 5. Measurements to record in DECISIONS.md

Run each and write down the answer. "Looks fine" is not a value.

| # | Measure | Command / where | Why it matters |
|---|---|---|---|
| 1 | Exact Node version | `node -v` over SSH | Pins CI's `node-version` |
| 2 | LVE limits: RAM, entry processes, CPU | cPanel → Resource Usage | Sets `NODE_OPTIONS=--max-old-space-size` (start at 384) |
| 3 | Node RSS at idle | `ps -o rss,cmd -C node` | Budget is < 250 MB (docs/12 section 1) |
| 4 | Passenger worker count under load | `ps aux \ | grep -c "[s]erver.js"` | **⚠** `workers × DB_CONNECTION_LIMIT` must stay under `max_user_connections` |
| 5 | `max_user_connections` | `SHOW VARIABLES LIKE 'max_user_connections';` | Same as above |
| 6 | **⚠** `x-forwarded-for` present and trustworthy | `curl -s https://<staging>/api/health -H 'X-Forwarded-For: 1.2.3.4'` then inspect | Decides the rate limiter's IP source in Phase 5 (docs/07 section 6) |
| 7 | **⚠** Outbound SMTP | `nc -zv smtp.gmail.com 587; nc -zv smtp.gmail.com 465` | If blocked, Phase 8 must use the host's own mail server |
| 8 | **⚠** Apache can serve `$STORAGE_DIR/media` via symlink | symlink into `public_html`, request a file | Decides the docs/11 section 3 fast path vs. routing media through Node |
| 9 | Cold start after restart | `time curl -s -o /dev/null https://<staging>/` right after `touch tmp/restart.txt` | Sizes the health-cron interval (docs/12 section 5) |
| 10 | Cached TTFB | `curl -w '%{time_starttransfer}\n' -o /dev/null -s https://<staging>/` | Budget < 300 ms |

---

## 6. Cron jobs (docs/13 section 7)

Add once the endpoints exist (Phase 8). Only the health ping is useful now:

```
*/5 * * * *  curl -fsS https://<staging>/api/health > /dev/null
```

- [ ] Health cron added and confirmed running

---

## 7. Backups (docs/13 section 8)

- [ ] `~/.my.cnf` created with credentials, `chmod 600`
- [ ] Nightly `mysqldump` cron added, 14-day retention
- [ ] One backup downloaded off-server and a **restore tested** on staging
