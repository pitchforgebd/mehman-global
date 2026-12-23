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
  RSYNC_FLAGS=(-az --delete --exclude '.env' --exclude 'tmp/' --exclude 'stderr.log' --exclude '_old/' --exclude 'node_modules/.cache')
  [ "$DRY_RUN" -eq 1 ] && RSYNC_FLAGS+=(--dry-run)
  rsync "${RSYNC_FLAGS[@]}" -e "ssh -p ${SSH_PORT}" dist/ "${TARGET}:${CPANEL_APP_ROOT}/"
else
  say "rsync not available — falling back to scp + remote unzip"
  ARCHIVE="$(ls -t site-*.zip 2>/dev/null | head -1 || true)"
  [ -n "$ARCHIVE" ] || die "No site-*.zip found and rsync is unavailable. Install rsync, or re-run the build so it produces an archive."
  echo "    archive: $ARCHIVE"
  if [ "$DRY_RUN" -eq 0 ]; then
    scp -P "${SSH_PORT}" "$ARCHIVE" "${TARGET}:${CPANEL_APP_ROOT}/_deploy.zip"
    # Never unzip over the running app (D-160). Extracting on top left every
    # file an older build had and this one does not: stale prerendered `.rsc`
    # payloads and chunks that called Server Actions the new server no longer
    # knew, so every lead form answered 409. Instead extract to _release/, then
    # swap each top-level entry the bundle ships, keeping the previous one in
    # _old/ for a rollback. Anything the bundle does not ship (.env, tmp/,
    # stderr.log) is left alone; the database and ~/storage are never touched.
    ssh -p "${SSH_PORT}" "${TARGET}" 'bash -s' <<REMOTE
set -u
cd '${CPANEL_APP_ROOT}'
chmod -R u+rwX _release _old 2>/dev/null; rm -rf _release _old
mkdir _release _old
unzip -q _deploy.zip -d _release; rc=\$?
if [ \$rc -gt 1 ] || [ ! -f _release/server.js ]; then
  echo "unzip failed (exit \$rc); the running app was not touched" >&2
  rm -rf _release _old; exit 1
fi
rm -f _deploy.zip
# A zip made by PowerShell's Compress-Archive extracts on Linux with folders
# nobody can enter. Unzipping over the old app hid that (the old folders kept
# their modes); a fresh extract does not, so set the modes before going live.
chmod -R u+rwX,go+rX _release
for entry in \$(ls -A _release); do
  if [ -e "\$entry" ]; then mv "\$entry" "_old/\$entry"; fi
  mv "_release/\$entry" "\$entry"
done
rmdir _release
echo "    swapped: \$(ls -A _old | tr '\n' ' ')"
REMOTE
  fi
fi

if [ "$DRY_RUN" -eq 1 ]; then say "Dry run complete — Passenger not restarted"; exit 0; fi

say "Restarting Passenger"
ssh -p "${SSH_PORT}" "${TARGET}" "mkdir -p '${CPANEL_APP_ROOT}/tmp' && touch '${CPANEL_APP_ROOT}/tmp/restart.txt'"

EXPECTED_COMMIT="$(node -p "require('./dist/BUILD_INFO.json').commit" 2>/dev/null || echo "")"
SMOKE_OK=1
if [ -n "${APP_URL:-}" ]; then
  say "Smoke test: ${APP_URL}/api/health reports ${EXPECTED_COMMIT:-the new build}"
  SMOKE_OK=0
  # Passenger needs a moment to spawn a fresh worker after restart.txt.
  for attempt in 1 2 3 4 5 6 7 8 9 10; do
    HEALTH="$(curl -fsS --max-time 20 "${APP_URL}/api/health" 2>/dev/null || true)"
    if [ -n "$HEALTH" ] && { [ -z "$EXPECTED_COMMIT" ] || printf '%s' "$HEALTH" | grep -q "\"commit\":\"${EXPECTED_COMMIT}\""; }; then
      echo "$HEALTH"; SMOKE_OK=1; break
    fi
    sleep 3
  done
fi

if [ "$SMOKE_OK" -ne 1 ]; then
  if ssh -p "${SSH_PORT}" "${TARGET}" "[ -d '${CPANEL_APP_ROOT}/_old' ]"; then
    printf '\n\033[31mHealth check failed — rolling back to the previous build.\033[0m\n' >&2
    ssh -p "${SSH_PORT}" "${TARGET}" 'bash -s' <<REMOTE
cd '${CPANEL_APP_ROOT}'
for entry in \$(ls -A _old); do chmod -R u+rwX "\$entry" 2>/dev/null; rm -rf "\$entry"; mv "_old/\$entry" "\$entry"; done
rmdir _old; touch tmp/restart.txt
REMOTE
  fi
  die "Deploy failed its health check. Check the Passenger log (docs/13 section 10)."
fi

# The previous build is only kept until the new one answers.
ssh -p "${SSH_PORT}" "${TARGET}" "cd '${CPANEL_APP_ROOT}' && { [ -d _old ] && chmod -R u+rwX _old && rm -rf _old; true; }"

say "Deployed"
