#!/usr/bin/env bash
# Fingerprints the app code (tracked and untracked files), so a phase can reuse the last green Demo as its smoke test.
# mark: after a green Demo, writes the fingerprint to .sim/last-green
# check: prints "same" and exits 0 when the app code matches it; "changed" and exits 1 otherwise
# Usage: src-unchanged.sh mark | check
set -uo pipefail
app=$("$(dirname "$0")/repo-value.sh" "App code") || {
  echo "src-unchanged: CLAUDE.md \"This repo\" has no App code row" >&2; exit 2; }
cd "$(git rev-parse --show-toplevel)" || exit 2

STAMP=.sim/last-green

# A deleted tracked file makes shasum fail; dropping it still changes the hash
fingerprint() {
  { git ls-files -z -co --exclude-standard -- "$app" | sort -z | xargs -0 shasum 2>/dev/null || true; } |
    shasum | cut -d' ' -f1
}

case "${1:-}" in
  mark)
    mkdir -p .sim
    fingerprint > "$STAMP"
    echo "marked $(cat "$STAMP")"
    ;;
  check)
    if [ -f "$STAMP" ] && [ "$(fingerprint)" = "$(cat "$STAMP")" ]; then
      echo "same: $app unchanged since the last green Demo"
    else
      echo "changed: run the smoke test"
      exit 1
    fi
    ;;
  *)
    echo "usage: src-unchanged.sh mark | check" >&2
    exit 2
    ;;
esac
