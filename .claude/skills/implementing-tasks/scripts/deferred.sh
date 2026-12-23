#!/bin/bash
# deferred.sh <slug> [--final]: every check a task moved to a later task, and whether it landed.
# Reads the vault's Feat_<slug>_planning.md and _implementation.md (read-only).
#   covered  T{n}'s check: the planning note tags T{n} `checked in T{m}`, and T{m}'s log names T{n}
#   pending  T{m} isn't logged yet
#   missing  T{m} is logged but its log never names T{n}: the check was moved and dropped,
#            or run without saying so. T{m}'s Verify gets one `T{n}: …` line per moved check.
#   open     an unticked line under the implementation note's "## Open checks"
# Exits 1 on any missing line, and with --final (acceptance) on any open one too.
# Run at each phase Demo and in acceptance. Why: checks moved to a later task were dropped in
# three features, and the planning note's tag was the only trace.
set -euo pipefail
slug=${1:?usage: deferred.sh <slug> [--final]}
final=${2:-}
# The vault is the Obsidian server's folder. .mcp.json is private, so only the main checkout has it.
main=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
vault=$(jq -er '.mcpServers.obsidian.args[-1]' "$main/.mcp.json")
plan="$vault/Feat_${slug}_planning.md"
impl="$vault/Feat_${slug}_implementation.md"
[ -f "$plan" ] || { echo "deferred: no $plan"; exit 2; }
bad=0

# "n m" per task line whose text says "checked in T{m}" (the tag or a Verify line under it)
pairs=$(awk '
  match($0, /\*\*T[0-9]+ /) { t = substr($0, RSTART + 3, RLENGTH - 4) }
  t != "" {
    s = $0
    while (match(s, /checked in T[0-9]+/)) {
      m = substr(s, RSTART + 12, RLENGTH - 12)
      if (m != t) print t, m
      s = substr(s, RSTART + RLENGTH)
    }
  }' "$plan" | sort -u -n)

while read -r n m; do
  [ -n "$n" ] || continue
  if [ ! -f "$impl" ] || ! grep -qE "^### T${m}([^0-9]|$)" "$impl"; then
    echo "pending  T$n's check, due in T$m (not logged yet)"
  elif awk -v m="$m" -v n="$n" '
      /^### / { inside = ($0 ~ ("^### T" m "([^0-9]|$)")); next }
      /^## / { inside = 0 }
      inside && $0 ~ ("T" n "([^0-9]|$)") { found = 1 }
      END { exit !found }' "$impl"; then
    echo "covered  T$n's check, in T$m"
  else
    echo "missing  T$n's check: T$m is logged, but has no 'T$n:' Verify line saying what of T$n it showed"
    bad=1
  fi
done <<< "$pairs"

if [ -f "$impl" ]; then
  open=$(awk '/^## /{ p = ($0 ~ /^## Open checks/); next }
    p && /^- \[ \]/ && !/\{what/ { print "open     " substr($0, 7) }' "$impl")
  if [ -n "$open" ]; then
    echo "$open"
    [ "$final" = "--final" ] && bad=1
  fi
fi
[ -n "$pairs" ] || echo "deferred: no task in the plan says 'checked in T{n}'"
exit $bad
