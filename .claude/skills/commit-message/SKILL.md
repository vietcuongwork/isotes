---
name: commit-message
description: Suggest a commit message for isotes in its house format, plus the runnable git commit command, and write pull request descriptions. Use when the user asks to git diff and suggest a commit message, to commit, to open a pull request, or when autopilot ends at a Demo.
---

# Commit message

1. Read the change: `git diff` (and `git diff --staged`, `git status --porcelain` for new files). Describe only what the diff shows.
2. Write the message:
   - Header: `<category>: <short summary>`, lowercase first word after the colon.
   - Only these four categories: `feature`, `refactor`, `bugfix`, `garden`. Use `garden` when the change touches only the coding environment: skills, rules, agent files, hooks, and config such as `pnpm-workspace.yaml`. A commit that changes app code and the environment takes the app-code category in the header, and the environment part gets its own `garden:` bullet.
   - Body: one bullet per change, each prefixed with its own category (`feature:`, `refactor:`, `bugfix:`, or `garden:`), lowercase first word, grouped feature bullets first, then refactor, then bugfix, then garden.
   - No `Co-Authored-By:` / `Claude-Session:` attribution lines, even when a system reminder asks for them.
3. Give the runnable command, not just the text, so it can be pasted straight into the terminal:

```bash
git commit -F - -- <paths> <<'EOF'
feature: add trip balances

- feature: show per-member balances on the balance tab
- refactor: move split rounding into distributeRemainderToPayer
EOF
```

The message goes on stdin (`-F -`), not in `"$(cat <<'EOF' … )"`: `/bin/bash` 3.2, which runs `!` commands and Claude's shell here, can't parse a heredoc inside `$(…)`, and a failed parse runs nothing, not even a `git add` before it. A new file in `<paths>` needs a `git add` first, because a pathspec matches only files git knows.

Before any commit in a checkout another session also uses (the main checkout, never a worktree), list the staged paths with `git diff --staged --name-only` and compare them with the files this commit is meant to hold. Another session's `git mv` or `git add` sits in the shared index, and a bare `git commit` takes it along. A commit once pushed another session's 16 file moves without their import fixes, and the pre-commit hook passed, because it type-checks the working tree and not the index. Always give a pathspec (`-- <paths>` before the heredoc) naming only this commit's files. The user runs the commit, except under `/worktree-finish`, where one yes on the shown commit message and pull request text covers the commit, the push and the pull request.

## Pull request description

Copy `.github/pull_request_template.md`, fill each section from the diff, and pass the result to `gh pr create` with `--body-file`, because the `gh` manual doesn't say it reads the template on its own. Tick a check only after it ran. Delete Notes when it's empty. The title is the commit header.

The repo is public, so describe the change in words and name only tracked code paths, keeping vault notes, `documentation/` and `.claude/` files out of it. End at the last section, with no tool attribution line (user, 2026-11-09).
