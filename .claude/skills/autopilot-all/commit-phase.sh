#!/usr/bin/env bash
# commit-phase.sh <phase> <message-file>: mark the green Demo and commit the phase in one call.
# One command with a fixed path lets a project allow rule cover it, so the auto-mode classifier
# never judges the commit. The driver logs the `commit <sha> <name>` line when HEAD moves.
# Run it from the checkout the phase changed (the main checkout, or the worktree).
set -euo pipefail

phase="${1:?usage: commit-phase.sh <phase> <message-file>}"
msg="${2:?usage: commit-phase.sh <phase> <message-file>}"
[ -f "$msg" ] || { echo "no message file: $msg" >&2; exit 2; }

# commit-message skill: no attribution trailers in a commit message
if grep -qiE '^(Co-Authored-By|Claude-Session):' "$msg"; then
  echo "refused: the message has a Co-Authored-By or Claude-Session line (commit-message skill)" >&2
  exit 2
fi

cd "$(git rev-parse --show-toplevel)"
.claude/skills/autopilot/scripts/src-unchanged.sh mark

# only these paths, so a stray file the phase left behind is reported and not committed
listed=$(.claude/skills/autopilot/scripts/repo-value.sh "Commit paths") || {
  echo "refused: CLAUDE.md \"This repo\" has no Commit paths row" >&2; exit 2; }
paths=()
while IFS= read -r p; do
  [ -e "$p" ] && paths+=("$p")
done <<< "$listed"
[ "${#paths[@]}" -gt 0 ] || { echo "refused: none of the Commit paths exist here" >&2; exit 2; }
git add -A -- "${paths[@]}"
git commit -q -F "$msg"
echo "committed $(git rev-parse --short HEAD) for phase $phase"

# anything the phase left outside the staged paths, so the stage can say so
left=$(git status --porcelain | head -20)
[ -z "$left" ] || { echo "not staged:"; echo "$left"; }
