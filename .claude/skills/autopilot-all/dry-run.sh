#!/bin/bash
# dry-run.sh <scenario>: build the scratch repo and a stub run.json, print the run folder.
# Scenarios: ok (three stub stages). Later phases add more.
set -eu
SCENARIO="${1:?usage: dry-run.sh <scenario>}"
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
DRY="$ROOT/.sim/scratch/autopilot-all/dry"
RUN="$DRY/.sim/autopilot-all/dry"

stub() { # stub <name> <model> <effort> <word>: one stage object
  jq -n --arg n "$1" --arg m "$2" --arg e "$3" --arg w "$4" '{
    name: $n, model: $m, effort: $e,
    prompt: ("Append the line " + $n + " to stub.txt in the current directory, using a shell command. Then end your reply with a last line that is exactly " + $w + " and nothing after it.")}'
}

case "$SCENARIO" in
  ok) stages=$(jq -s '.' <(stub stage-a haiku low done) <(stub stage-b haiku medium done) <(stub stage-c haiku low done)) ;;
  *) echo "unknown scenario: $SCENARIO" >&2; exit 2 ;;
esac

rm -rf "$DRY"
mkdir -p "$RUN"
git -C "$DRY" init -q
echo "dry" > "$DRY/README.md"
git -C "$DRY" add README.md
git -C "$DRY" -c user.name=dry -c user.email=dry@example.com commit -q -m "dry baseline"

jq -n --argjson stages "$stages" --arg cwd "$DRY" --arg started "$(date -u +%FT%TZ)" '{
  slug: "dry", branch: "main", worktree: "", cwd: $cwd, state: "queued", stage: 1,
  stages: $stages, pid: null, stage_pid: null, started: $started, continues: 0, history: []}' \
  > "$RUN/run.json"
echo "$RUN"
