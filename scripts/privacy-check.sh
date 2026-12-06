#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

FAIL=0

echo "[privacy-check] Checking repository root: $ROOT"

# 1. Ensure workspace/ and my-audit/ are never tracked by git
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  TRACKED_PRIVATE="$(git ls-files workspace my-audit '*.private.*' '*.local.*' 2>/dev/null || true)"
  if [ -n "$TRACKED_PRIVATE" ]; then
    echo "FAIL: Private workspace files are tracked by git:"
    echo "$TRACKED_PRIVATE"
    FAIL=1
  fi
fi

# 2. Scan publishable files for hardcoded local home paths
# (.git is a directory in a clone but a pointer file in a git worktree; exclude both.)
SELF_REL="scripts/privacy-check.sh"
MATCHES="$(grep -rnE '(/Users/[A-Za-z0-9._-]+|/home/[A-Za-z0-9._-]+|C:\\Users\\)' \
  --exclude-dir=node_modules \
  --exclude-dir=dist \
  --exclude-dir=workspace \
  --exclude-dir=my-audit \
  --exclude-dir=.git \
  --exclude='.git' \
  --exclude='package-lock.json' \
  . 2>/dev/null | grep -v "^./${SELF_REL}:" || true)"

if [ -n "$MATCHES" ]; then
  echo "FAIL: Found hardcoded local home paths:"
  echo "$MATCHES"
  FAIL=1
fi

# 3. Check for restricted license tag accidentally copied in
RESTRICTED="$(grep -rniE 'tianji-ziwei' \
  --exclude-dir=node_modules \
  --exclude-dir=dist \
  --exclude-dir=workspace \
  --exclude-dir=my-audit \
  --exclude-dir=.git \
  . 2>/dev/null | grep -v "^./${SELF_REL}:" || true)"

if [ -n "$RESTRICTED" ]; then
  echo "FAIL: Found unexpected reference to restricted third-party source:"
  echo "$RESTRICTED"
  FAIL=1
fi

if [ "$FAIL" -ne 0 ]; then
  echo "[privacy-check] FAILED. Fix violations before committing or pushing."
  exit 1
fi

echo "[privacy-check] OK: zero private tracked files, zero local paths, zero restricted imports."
