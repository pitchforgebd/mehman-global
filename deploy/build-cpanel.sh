#!/usr/bin/env bash
#
# Build the cPanel deployment bundle — docs/13 section 3.
#
# Runs on a developer machine or in CI, never on the shared host: cPanel kills
# long CPU-heavy processes (docs/12 section 5). Because every runtime dependency
# is pure JS (docs/02 section 6), a bundle built on Windows, macOS or Linux runs
# unchanged on the Linux host — which this script verifies rather than assumes.
#
# Usage: bash deploy/build-cpanel.sh [--allow-dirty] [--skip-checks]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

ALLOW_DIRTY=0
SKIP_CHECKS=0
for arg in "$@"; do
  case "$arg" in
    --allow-dirty) ALLOW_DIRTY=1 ;;
    --skip-checks) SKIP_CHECKS=1 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

say () { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
die () { printf '\n\033[31mERROR: %s\033[0m\n' "$1" >&2; exit 1; }

# ── 1. Refuse to ship something that is not in git ──────────────────────────
if git rev-parse --git-dir >/dev/null 2>&1; then
  if [ "$ALLOW_DIRTY" -eq 0 ] && [ -n "$(git status --porcelain)" ]; then
    die "Working tree is dirty. Commit first, or pass --allow-dirty for a throwaway build."
  fi
  GIT_SHA="$(git rev-parse --short HEAD 2>/dev/null || echo unknown)"
else
  GIT_SHA="nogit"
fi

APP_VERSION="$(node -p "require('./package.json').version")"
BUILD_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

# Surfaced by /api/health so you can confirm which build is live.
export NEXT_PUBLIC_APP_VERSION="$APP_VERSION"
export NEXT_PUBLIC_BUILD_COMMIT="$GIT_SHA"
export NEXT_PUBLIC_BUILD_TIME="$BUILD_TIME"

say "Installing dependencies (frozen lockfile)"
pnpm install --frozen-lockfile

say "Generating Prisma client"
pnpm prisma generate

if [ "$SKIP_CHECKS" -eq 0 ]; then
  say "Quality gate: typecheck, lint, unit tests"
  pnpm typecheck
  pnpm lint
  pnpm test
else
  printf '\033[33mWARNING: quality gate skipped (--skip-checks)\033[0m\n'
fi

say "Building (output: standalone) from a clean .next"
# A build reuses .next/static and writes only what changed, so files from an
# earlier local build can ride along into dist/ (D-160). Start clean.
rm -rf .next
pnpm build

# ── 2. Assemble the bundle ──────────────────────────────────────────────────
say "Pruning dangling symlinks from the standalone output"
# Excluding sharp from output tracing (see next.config.ts) leaves symlinks in
# node_modules/.pnpm pointing at a package that is no longer there. They are
# harmless at runtime but break every copy tool, so remove them at the source.
PRUNED=0
while IFS= read -r link; do
  [ -n "$link" ] || continue
  rm -f "$link"
  PRUNED=$((PRUNED + 1))
done < <(find .next/standalone -type l 2>/dev/null | while IFS= read -r l; do [ -e "$l" ] || printf '%s\n' "$l"; done)
echo "    pruned $PRUNED dangling symlink(s)"

say "Assembling dist/"
rm -rf dist
mkdir -p dist
cp -r .next/standalone/. dist/
mkdir -p dist/.next
cp -r .next/static dist/.next/static
[ -d public ] && cp -r public dist/public
# prisma/ travels with the bundle so `prisma migrate deploy` can run over SSH
# from the app root (docs/13 section 5).
cp -r prisma dist/prisma
cp prisma.config.ts dist/prisma.config.ts

# Next copies .env into .next/standalone verbatim. Shipping it would push local
# development secrets (APP_ENCRYPTION_KEY, SESSION_SECRET, CRON_SECRET,
# DATABASE_URL) to the host and overwrite the real values set in the cPanel
# panel. Strip every env file; the gate below then verifies none came back.
STRIPPED=0
for envfile in dist/.env dist/.env.*; do
  if [ -f "$envfile" ] && [ "$(basename "$envfile")" != ".env.example" ]; then
    rm -f "$envfile"
    STRIPPED=$((STRIPPED + 1))
  fi
done
[ "$STRIPPED" -gt 0 ] && echo "    stripped $STRIPPED env file(s) copied in by the Next build"

cat > dist/BUILD_INFO.json <<JSON
{
  "version": "$APP_VERSION",
  "commit": "$GIT_SHA",
  "builtAt": "$BUILD_TIME",
  "builtWithNode": "$(node -v)",
  "builtOn": "$(uname -s 2>/dev/null || echo unknown)"
}
JSON

# ── 3. Gates that must hold before anything leaves this machine ─────────────
say "Gate: no native modules in the runtime bundle (docs/02 section 6)"
NATIVE="$(find dist -name '*.node' 2>/dev/null || true)"
if [ -n "$NATIVE" ]; then
  printf '%s\n' "$NATIVE" >&2
  die "Native module(s) found in the runtime bundle. A binary built for this OS will not run on the Linux host."
fi
echo "    ok — none found"

say "Gate: no secrets in the bundle"
[ -f dist/.env ] && die "dist/.env exists. Environment variables belong in the cPanel panel, never in the bundle."
if find dist -maxdepth 2 -name '.env*' ! -name '.env.example' | grep -q .; then
  die "An .env file is present in dist/."
fi
echo "    ok — none found"

say "Gate: server.js is present and parses"
[ -f dist/server.js ] || die "dist/server.js missing — the standalone build did not complete."
node --check dist/server.js
echo "    ok"

# ── 4. Archive (rollback artefact; rsync is the primary deploy path) ────────
ARCHIVE="site-$(date -u +%Y%m%d-%H%M%S)-${GIT_SHA}.zip"
say "Creating $ARCHIVE"
if command -v zip >/dev/null 2>&1; then
  (cd dist && zip -qr "../$ARCHIVE" .)
elif command -v powershell.exe >/dev/null 2>&1; then
  powershell.exe -NoProfile -Command "Compress-Archive -Path 'dist\*' -DestinationPath '$ARCHIVE' -Force" >/dev/null
else
  printf '\033[33mWARNING: neither zip nor powershell found; skipping archive. rsync deploy still works.\033[0m\n'
  ARCHIVE="(none)"
fi

say "Done"
cat <<SUMMARY
  version : $APP_VERSION
  commit  : $GIT_SHA
  built   : $BUILD_TIME
  bundle  : dist/  ($(du -sh dist 2>/dev/null | cut -f1))
  archive : $ARCHIVE

  Next: bash deploy/push-cpanel.sh
SUMMARY
