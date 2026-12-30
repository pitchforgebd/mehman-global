# Release: the 2026 redesign

How to put branch `redesign/2026-site` on the live site, check it, and go back
if something is wrong. Rehearsed on 2026-12-29 with a copy of the database from
before the redesign and the build that is live today (`e07824a`): every step
below except the SSH connection itself was run there.

**Released on 2026-12-29**, build `f5c2a1b`, on live since about 11:40 Dhaka time. The
steps are kept for going back and as the pattern for the next release.

General notes on the host are in `13-deployment-cpanel.md` and `OPERATIONS.md`.

## What changes

- **Migrations (2, both only add):** `20261228060000_redesign_modules`,
  `20261229060000_simple_content`. The live build keeps working after them.
- **Environment variables:** none added, none changed.
- **Packages:** none added at runtime.
- **Role permission:** `site_content` is given to the roles that manage Clients.
- **Content:** `pnpm import:content` adds the design's slides, categories,
  solutions, countries, gallery, one client, service texts and footer links. It
  never changes an entry it finds. **Home is replaced once**; the version before
  stays in its history.
- **Search engines:** the live site told them to stay away on every page. After
  this release it does not. To keep them out for longer, switch on SEO > Robots
  & sitemap > "Discourage search engines" first.

## Before you start

Use **Git Bash** in the project folder, all steps in one window. Allow 30 to 45
minutes, at a quiet hour. `cpuser_site` stands for the live database and its
user; the real names are in cPanel > Setup Node.js App > Environment variables,
and so is `STORAGE_DIR`.

```bash
set -a; . deploy/.deploy.env; set +a
SSH="ssh -p $CPANEL_SSH_PORT $CPANEL_USER@$CPANEL_HOST"
```

## 1. Back up the live site

```bash
$SSH 'mkdir -p ~/storage/backups && mysqldump --single-transaction --quick --no-tablespaces -u cpuser_site -p cpuser_site | gzip > ~/storage/backups/before-redesign.sql.gz && gunzip -c ~/storage/backups/before-redesign.sql.gz | tail -1'
$SSH 'cd ~/storage && tar czf ~/before-redesign-files.tar.gz --exclude=backups . && ls -la ~/before-redesign-files.tar.gz'
mkdir -p backup-live && scp -P $CPANEL_SSH_PORT "$CPANEL_USER@$CPANEL_HOST:storage/backups/before-redesign.sql.gz" "$CPANEL_USER@$CPANEL_HOST:before-redesign-files.tar.gz" backup-live/
```

The first command must end with `-- Dump completed`. Do not go on without both
files on your own computer. They hold visitors' data: move them out of the
project folder and never commit them. Keep `site-20261223-153907-e07824a.zip`;
it is the build that is live now.

## 2. Build

`build-cpanel.sh` starts from a clean `.next`, which fails while `pnpm dev` is
running. Either stop it, or build in a separate copy:
`git worktree add --detach ../mehman-global-release HEAD`, copy `.env` and
`deploy/.deploy.env` into it, `pnpm install --frozen-lockfile`,
`pnpm db:generate`, then build and push from there.

```bash
git switch redesign/2026-site
git status --short        # only the old .deploy-prisma-deps*.txt and site.tar.gz
bash deploy/build-cpanel.sh --allow-dirty
```

## 3. Migrate the live database

The bundle has no Prisma command line, so this runs from your computer through
an SSH tunnel. In a **second** Git Bash window, and leave it open:

```bash
set -a; . deploy/.deploy.env; set +a
ssh -N -L 3307:127.0.0.1:3306 -p $CPANEL_SSH_PORT $CPANEL_USER@$CPANEL_HOST
```

In the first window:

```bash
read -rsp 'Live database password: ' DB_PASSWORD; echo; export DB_PASSWORD
export DB_HOST=127.0.0.1 DB_PORT=3307 DB_USER=cpuser_site DB_NAME=cpuser_site
export DATABASE_URL="mysql://$DB_USER:$(node -p 'encodeURIComponent(process.env.DB_PASSWORD)')@127.0.0.1:3307/$DB_NAME"
export APP_URL=https://mehmanglobalservice.com STORAGE_DIR="$PWD/storage-live"
mkdir -p storage-live

npx prisma migrate status     # must name the live database and 2 waiting migrations
npx prisma migrate deploy
npx tsx scripts/grant-site-content.ts
```

If `migrate status` shows `mehman_global`, stop: that is the local database.

## 4. Put the new build live

```bash
bash deploy/push-cpanel.sh
```

It swaps the build, restarts, waits for `/api/health` and goes back by itself if
that fails. The site now has the new look with the old Home content.

## 5. Add the content

```bash
pnpm import:content --dry-run   # read the list first
pnpm import:content
scp -P $CPANEL_SSH_PORT -r storage-live/media "$CPANEL_USER@$CPANEL_HOST:storage/"
pnpm import:content             # must say: 0 added
```

If the import stops part way, run it again: what is already in stays, and it
carries on with the rest. A picture can then be in Media twice.

Run the copy straight after the import: until it ends, the new pictures are
missing on the site. If `STORAGE_DIR` on the host is not `~/storage`, change the
last part of the `scp` line.

## 6. Check

The sweep takes about 5 minutes, longer on a slow line. A page that times out
there can still be fast on the host: time it over SSH before blaming the site.

```bash
BASE_URL=https://mehmanglobalservice.com pnpm qa:live
curl -s https://mehmanglobalservice.com/ | grep -c 'noindex'    # 0
```

Then by hand: Home, one category, one country, one service, a test message from
the contact form, signing in to the dashboard. Close both windows, and delete
`storage-live/`.

In the dashboard: take the "Feni Live Bakery" logo out of the Gallery page if it
does not belong there, and send the sitemap to Search Console.

After a good release: merge `redesign/2026-site` into `main`.

## Going back

**After step 3 or 4, before the import:** put the old zip back. The added tables
do no harm.

```bash
touch site-20261223-153907-e07824a.zip      # push-cpanel.sh sends the newest zip
rm -rf dist && mkdir dist && unzip -q site-20261223-153907-e07824a.zip -d dist
bash deploy/push-cpanel.sh
```

**After the import:** the old build cannot read the new Home and shows an error
there. First run this in phpMyAdmin, then put the old zip back as above:

```sql
UPDATE pages p
JOIN page_revisions r ON r.pageId = p.id AND r.note = 'Home page before the new design'
SET p.publishedRevisionId = r.id
WHERE p.slug = '';
UPDATE content_version SET version = version + 1;
```

Hide "Crews and solutions", "Open categories" and "Where we deploy" in
Dashboard > Menus; the old build has no such pages. Messages and CVs that came in
meanwhile are kept.

**Only if data is damaged**, restore `before-redesign.sql.gz`. That loses every
message and CV received since step 1, so export the leads first.
