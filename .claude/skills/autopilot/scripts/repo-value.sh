#!/usr/bin/env bash
# repo-value.sh "<row>": print the values of one row of CLAUDE.md "This repo", one per line.
# A value is the text between backticks. It reads the main checkout's CLAUDE.md, because the file
# is private and a worktree has no copy. Exits 1 with no output when there is no such row.
set -uo pipefail
row="${1:?usage: repo-value.sh \"<row>\"}"
main=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
line=$(grep -F "| $row |" "$main/CLAUDE.md" 2> /dev/null | head -1)
[ -n "$line" ] || exit 1
grep -o '`[^`]*`' <<< "$line" | tr -d '`'
