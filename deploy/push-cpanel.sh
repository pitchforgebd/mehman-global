#!/usr/bin/env bash
#
# Push dist/ to the cPanel host and restart Passenger — docs/13 section 4.
#
# Credentials live in deploy/.deploy.env, which is gitignored. Copy
# deploy/.deploy.env.example and fill it in. Nothing secret is ever committed.
#
# Usage: bash deploy/push-cpanel.sh [--dry-run]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

DRY_RUN=0
[ "${1:-}" = "--dry-run" ] && DRY_RUN=1

say () { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
die () { printf '\n\033[31mERROR: %s\033[0m\n' "$1" >&2; exit 1; }

[ -f deploy/.deploy.env ] || die "deploy/.deploy.env not found. Copy deploy/.deploy.env.example and fill it in."
# shellcheck source=/dev/null
set -a; . deploy/.deploy.env; set +a

: "${CPANEL_HOST:?set CPANEL_HOST in deploy/.deploy.env}"
: "${CPANEL_USER:?set CPANEL_USER in deploy/.deploy.env}"
: "${CPANEL_APP_ROOT:?set CPANEL_APP_ROOT in deploy/.deploy.env}"
SSH_PORT="${CPANEL_SSH_PORT:-22}"
TARGET="${CPANEL_USER}@${CPANEL_HOST}"

[ -d dist ] || die "dist/ not found. Run: bash deploy/build-cpanel.sh"
[ -f dist/server.js ] || die "dist/server.js missing — the bundle looks incomplete."

say "Target: ${TARGET}:${CPANEL_APP_ROOT} (port ${SSH_PORT})"
if [ "$DRY_RUN" -eq 1 ]; then echo "    dry run — nothing will be transferred"; fi

# .env must never be overwritten: it lives only on the host.
if command -v rsync >/dev/null 2>&1; then
  say "Transferring with rsync"
  RSYNC_FLAGS=(-az --delete --exclude '.env' --exclude 'tmp/' --exclude 'node_modules/.cache')
  [ "$DRY_RUN" -eq 1 ] && RSYNC_FLAGS+=(--dry-run)
  rsync "${RSYNC_FLAGS[@]}" -e "ssh -p ${SSH_PORT}" dist/ "${TARGET}:${CPANEL_APP_ROOT}/"
else
  say "rsync not available — falling back to scp + remote unzip"
  ARCHIVE="$(ls -t site-*.zip 2>/dev/null | head -1 || true)"
  [ -n "$ARCHIVE" ] || die "No site-*.zip found and rsync is unavailable. Install rsync, or re-run the build so it produces an archive."
  echo "    archive: $ARCHIVE"
  if [ "$DRY_RUN" -eq 0 ]; then
    scp -P "${SSH_PORT}" "$ARCHIVE" "${TARGET}:${CPANEL_APP_ROOT}/_deploy.zip"
    ssh -p "${SSH_PORT}" "${TARGET}" "cd '${CPANEL_APP_ROOT}' && chmod -R u+rwX .next prisma public src 2>/dev/null; unzip -oq _deploy.zip; rc=\$?; [ \$rc -le 1 ] && rm -f _deploy.zip"
  fi
fi

if [ "$DRY_RUN" -eq 1 ]; then say "Dry run complete — Passenger not restarted"; exit 0; fi

say "Restarting Passenger"
ssh -p "${SSH_PORT}" "${TARGET}" "mkdir -p '${CPANEL_APP_ROOT}/tmp' && touch '${CPANEL_APP_ROOT}/tmp/restart.txt'"

if [ -n "${APP_URL:-}" ]; then
  say "Smoke test: ${APP_URL}/api/health"
  # Passenger needs a moment to spawn a fresh worker after restart.txt.
  for attempt in 1 2 3 4 5 6 7 8 9 10; do
    if curl -fsS --max-time 20 "${APP_URL}/api/health" 2>/dev/null; then echo; break; fi
    [ "$attempt" -eq 10 ] && printf '\n\033[33mWARNING: health check did not pass. Check the Passenger log (docs/13 section 10).\033[0m\n'
    sleep 3
  done
fi

say "Deployed"
