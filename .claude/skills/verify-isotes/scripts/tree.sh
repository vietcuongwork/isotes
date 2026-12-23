#!/usr/bin/env bash
# Prints the screen's labels that contain a text, one per line, from one Maestro tree read.
# Never prints the raw tree (~150 KB). Run it after a flow: the session's first CLI call
# starts Maestro's driver, which brings the iOS home screen forward.
# Usage: tree.sh "<text>"   (a fixed string, not a regex)
set -uo pipefail
. "$(dirname "$0")/sim-env.sh"
cd "$(git rev-parse --show-toplevel)" || exit 2
[ $# -eq 1 ] || { echo 'usage: tree.sh "<text>"' >&2; exit 2; }

# hierarchy has no output flag and logs to ~/.maestro/tests/, so its Java home moves to .sim/maestro/home/
out=$(JAVA_TOOL_OPTIONS=-Duser.home=$PWD/.sim/maestro/home maestro --device "$SIM" hierarchy 2>/dev/null) || {
  echo "tree.sh: maestro hierarchy failed. Fix: run doctor.sh; a dead driver needs a flow run first." >&2; exit 1; }
hits=$(jq -r '.. | .attributes? // empty | [.accessibilityText, .text, ."resource-id"]
  | map(select(. != null and . != "")) | unique | join(" | ") | select(. != "")' <<<"$out" | awk '!seen[$0]++' | grep -F -- "$1")
[ -n "$hits" ] || { echo "tree.sh: no label contains '$1' on this screen" >&2; exit 1; }
echo "$hits"
