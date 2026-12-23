#!/bin/bash
# preflight.sh <slug> <note-path>: the launcher's checks that need no vault read.
# Prints one `refuse: <reason>` line per failed check and exits 1, or `preflight ok`.
# The vault checks (Branch line, schema clash) are the launcher's own, see SKILL.md.
# Overrides for tests: AUTOPILOT_ALL_HISTORY (Plannotator history folder),
# AUTOPILOT_ALL_RUNS (run folders).
set -u
SLUG="${1:?usage: preflight.sh <slug> <note-path>}"
NOTE="${2:?usage: preflight.sh <slug> <note-path>}"
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
HISTORY="${AUTOPILOT_ALL_HISTORY:-$HOME/.plannotator/history/$(basename "$ROOT")}"
RUNS="${AUTOPILOT_ALL_RUNS:-$ROOT/.sim/autopilot-all}"

refused=0
refuse() { echo "refuse: $1"; refused=1; }

# 1. an approved copy of the planning note (Plannotator saves one per review)
if ! ls -d "$HISTORY"/annotate-feat-"$SLUG"-planning-md-*/ > /dev/null 2>&1; then
  refuse "no approved copy of the planning note for $SLUG (no annotate-feat-$SLUG-planning-md-* folder in $HISTORY)"
fi

# 2. the plan has nothing a headless run can't do, and its facts hold
if ! out=$(node "$ROOT/.claude/skills/autopilot-all/headless-check.cjs" "$NOTE" 2>&1); then
  refuse "$(tr '\n' ';' <<< "$out")"
fi
value() { (cd "$ROOT" && .claude/skills/autopilot/scripts/repo-value.sh "$1"); }
# the row reads `<command> <note>`; a repo without the row has no plan check
if check=$(value "Plan check"); then
  check="${check%% <note>*}"
  # $check is split into words on purpose: it is a command with its arguments
  (cd "$ROOT" && $check "$NOTE") > /dev/null 2>&1 ||
    refuse "the plan check failed: run $check on the planning note to see why"
fi
value "Commit paths" > /dev/null ||
  refuse "CLAUDE.md \"This repo\" has no Commit paths row, so a phase can't commit"

# 3. no run for this slug is still going (a stale running state with a dead pid is not a run)
J="$RUNS/$SLUG/run.json"
if [ -f "$J" ] && [ "$(jq -r '.state' "$J")" = running ]; then
  pid=$(jq -r '.pid // empty' "$J")
  if [ -n "$pid" ] && kill -0 "$pid" 2> /dev/null; then
    refuse "a run for $SLUG is already running (driver pid $pid)"
  fi
fi

[ "$refused" = 0 ] && echo "preflight ok"
exit "$refused"
