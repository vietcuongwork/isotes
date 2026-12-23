#!/bin/bash
# dry-run.sh <scenario>: build the scratch repo and a stub run.json, print the run folder.
# Scenarios: ok, continue, continue3, crash, crash2, limit, limit-forever, hardstop,
# nostageword, added, branch-main, branch-nocommit, branch-worktree, handoff, error-result.
# limit-forever and error-result need dry-bin/ first on the driver's PATH.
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

# fake <name> <text> <is_error>: a stage answered by dry-bin/claude, not a model
fake() {
  jq -n --arg n "$1" --arg t "$2" --argjson e "$3" \
    '{name: $n, model: "haiku", effort: "low", prompt: "fake", fake: {text: $t, error: $e}}'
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

# codestub <name> <dir> <commit|nocommit>: a code-phase stage that writes code.txt in <dir> and
# commits it (or not), the way a phase's Demo commit would
codestub() {
  jq -n --arg n "$1" --arg d "$2" --arg c "$3" '{
    name: $n, model: "haiku", effort: "low", code: true,
    prompt: ("Using shell commands, append the line " + $n + " to " + $d + "/code.txt." +
      (if $c == "commit" then " Then commit it with exactly this command: git -C " + $d + " add code.txt && git -C " + $d + " -c user.name=dry -c user.email=dry@example.com commit -q -m " + $n + ". Do not push."
       else " Do not commit it." end) +
      " Then end your reply with a last line that is exactly the following text, with nothing after it: done")}'
}

# handoffcode <name> <dir>: a code stage that commits, then appends one park and one workaround
# line to the run log, the way a stuck task and a frozen target would
handoffcode() {
  jq -n --arg n "$1" --arg d "$2" '{
    name: $n, model: "haiku", effort: "low", code: true,
    prompt: ("Using shell commands, append the line " + $n + " to " + $d + "/code.txt. Then commit it with exactly this command: git -C " + $d + " add code.txt && git -C " + $d + " -c user.name=dry -c user.email=dry@example.com commit -q -m " + $n + ". Do not push. Then run this exact shell command: printf \"park stub-task: criterion pending your call\\nworkaround stub-task: stub workaround\\n\" >> \"$AUTOPILOT_ALL_RUN/log\". Then end your reply with a last line that is exactly the following text, with nothing after it: done")}'
}

# notestage <name> <instruction>: a stage that edits Scratch_autopilot-review.md in the vault
# through the obsidian MCP tools, then answers done
notestage() {
  jq -n --arg n "$1" --arg i "$2" '{
    name: $n, model: "haiku", effort: "low",
    prompt: ("Use the obsidian MCP tools (load them with ToolSearch if they are deferred), not shell commands. " + $i + " Then end your reply with a last line that is exactly the following text, with nothing after it: done")}'
}

BRANCH=main
WT=""
WTDIR="$ROOT/.sim/scratch/autopilot-all/dry-stub"
case "$SCENARIO" in
  branch-main) stages=$(jq -s '.' <(codestub phase-1 "$DRY" commit) <(codestub phase-2 "$DRY" commit)) ;;
  branch-nocommit) stages=$(jq -s '.' <(codestub phase-1 "$DRY" nocommit)) ;;
  branch-worktree)
    BRANCH="feature/stub (worktree)"
    WT="$WTDIR"
    stages=$(jq -s '.' <(codestub phase-1 "$WTDIR" commit) <(codestub phase-2 "$WTDIR" commit))
    ;;
  handoff)
    stages=$(jq -s '.' <(handoffcode phase-1 "$DRY") \
      <(notestage review "Call write_note with path Scratch_autopilot-review.md and this content: a first line # Scratch review, then a line ## Summary, then a line ### Cost and time, then a line | Stage | Model | Cost | Time |, then a line ## Handoff diff, then a line stub handoff diff, then a line ## Retro. Add no other text.") \
      <(notestage acceptance "Call patch_note on Scratch_autopilot-review.md: replace the line stub handoff diff with the two lines stub handoff diff and backlog: none linked or tagged.") \
      <(notestage retro "Call patch_note on Scratch_autopilot-review.md: replace the line ## Retro with the two lines ## Retro and stub proposal 1, none applied.")) ;;
  ok) stages=$(jq -s '.' <(stub stage-a haiku low done) <(stub stage-b haiku medium done) <(stub stage-c haiku low done)) ;;
  continue) stages=$(jq -s '.' <(counted stage-a 3 "continue T1" done) <(stub stage-b haiku low done)) ;;
  continue3) stages=$(jq -s '.' <(stub stage-a haiku low "continue T1") <(stub stage-b haiku low done)) ;;
  crash | crash2) stages=$(jq -s '.' <(stub stage-a haiku low done) <(slow stage-b done) <(stub stage-c haiku low done)) ;;
  limit) stages=$(jq -s '.' <(counted stage-a 2 "Claude usage limit reached" done) <(stub stage-b haiku low done)) ;;
  limit-forever) stages=$(jq -s '.' <(fake stage-a "Claude usage limit reached" false) <(fake stage-b done false)) ;;
  error-result) stages=$(jq -s '.' <(fake stage-a "API Error: 500 internal" true) <(fake stage-b done false)) ;;
  hardstop) stages=$(jq -s '.' <(stub stage-a haiku low done) <(stub stage-b haiku low "stopped: file not in plan") <(stub stage-c haiku low done)) ;;
  # a last line that is prose, not a stage word: the driver's own harness stop
  nostageword) stages=$(jq -s '.' <(stub stage-a haiku low done) <(stub stage-b haiku low "The line is appended and the stage is finished.") <(stub stage-c haiku low done)) ;;
  # review adds a phase; start with AUTOPILOT_ALL_ADDED_STUB set so the inserted stage is a stub too
  added) stages=$(jq -s '.' <(stub review haiku low "added phase-x") <(stub acceptance haiku low done)) ;;
  *) echo "unknown scenario: $SCENARIO" >&2; exit 2 ;;
esac

rm -rf "$DRY" "$WTDIR"
mkdir -p "$RUN"
git -C "$DRY" init -q -b main
echo "dry" > "$DRY/README.md"
git -C "$DRY" add README.md
git -C "$DRY" -c user.name=dry -c user.email=dry@example.com commit -q -m "dry baseline"
# the dry run stands in for the launcher's worktree step (no app to prepare)
[ -n "$WT" ] && git -C "$DRY" worktree add -q -b feature/stub "$WT"
# the handoff stages write vault notes: give the scratch repo the real obsidian server
if [ "$SCENARIO" = handoff ]; then
  jq '{mcpServers: {obsidian: .mcpServers.obsidian}}' "$ROOT/.mcp.json" > "$DRY/.mcp.json"
  mkdir -p "$DRY/.claude"
  echo '{"enableAllProjectMcpServers": true}' > "$DRY/.claude/settings.json"
fi

jq -n --argjson stages "$stages" --arg cwd "$DRY" --arg started "$(date -u +%FT%TZ)" \
  --arg branch "$BRANCH" --arg wt "$WT" '{
  slug: "dry", branch: $branch, worktree: $wt, cwd: $cwd, state: "queued", stage: 1,
  stages: $stages, pid: null, stage_pid: null, started: $started, continues: 0, last_task: null, history: []}' \
  > "$RUN/run.json"
echo "$RUN"
