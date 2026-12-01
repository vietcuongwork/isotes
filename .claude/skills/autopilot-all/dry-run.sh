#!/bin/bash
# dry-run.sh <scenario>: build the scratch repo and a stub run.json, print the run folder.
# Scenarios: ok, continue, continue3, crash, crash2, limit, limit-forever, hardstop. Later phases add more.
set -eu
SCENARIO="${1:?usage: dry-run.sh <scenario>}"
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
DRY="$ROOT/.sim/scratch/autopilot-all/dry"
RUN="$DRY/.sim/autopilot-all/dry"

stub() { # stub <name> <model> <effort> <word>: one stage object
  jq -n --arg n "$1" --arg m "$2" --arg e "$3" --arg w "$4" '{
    name: $n, model: $m, effort: $e,
    prompt: ("Append the line " + $n + " to stub.txt in the current directory, using a shell command. Then end your reply with a last line that is exactly the following text, with nothing after it: " + $w)}'
}

# counted <name> <k> <word1> <word2>: append a line, then answer word1 until the line has been seen k times
counted() {
  jq -n --arg n "$1" --arg k "$2" --arg w1 "$3" --arg w2 "$4" '{
    name: $n, model: "haiku", effort: "low",
    prompt: ("Append the line " + $n + " to stub.txt in the current directory, using a shell command. Then count how many lines of stub.txt equal " + $n + " with grep -cx. If that count is less than " + $k + ", end your reply with a last line that is exactly " + $w1 + " and nothing after it. Otherwise end your reply with a last line that is exactly " + $w2 + " and nothing after it.")}'
}

# slow <name> <word>: append a line, wait 25 s with perl (a bare sleep is refused), then answer
slow() {
  jq -n --arg n "$1" --arg w "$2" '{
    name: $n, model: "haiku", effort: "low",
    prompt: ("Append the line " + $n + " to stub.txt in the current directory, using a shell command. Then run this exact shell command and wait for it: perl -e \"sleep 25\". Then end your reply with a last line that is exactly " + $w + " and nothing after it.")}'
}

case "$SCENARIO" in
  ok) stages=$(jq -s '.' <(stub stage-a haiku low done) <(stub stage-b haiku medium done) <(stub stage-c haiku low done)) ;;
  continue) stages=$(jq -s '.' <(counted stage-a 3 "continue T1" done) <(stub stage-b haiku low done)) ;;
  continue3) stages=$(jq -s '.' <(stub stage-a haiku low "continue T1") <(stub stage-b haiku low done)) ;;
  crash | crash2) stages=$(jq -s '.' <(stub stage-a haiku low done) <(slow stage-b done) <(stub stage-c haiku low done)) ;;
  limit) stages=$(jq -s '.' <(counted stage-a 2 "Claude usage limit reached" done) <(stub stage-b haiku low done)) ;;
  limit-forever) stages=$(jq -s '.' <(stub stage-a haiku low "Claude usage limit reached") <(stub stage-b haiku low done)) ;;
  hardstop) stages=$(jq -s '.' <(stub stage-a haiku low done) <(stub stage-b haiku low "stopped: file not in plan") <(stub stage-c haiku low done)) ;;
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
  stages: $stages, pid: null, stage_pid: null, started: $started, continues: 0, last_task: null, history: []}' \
  > "$RUN/run.json"
echo "$RUN"
