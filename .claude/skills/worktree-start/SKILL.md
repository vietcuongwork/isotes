---
name: worktree-start
description: Start a worktree (a linked git worktree with its own branch and its own running app) from the main checkout. Typed as /worktree-start <feature|bugfix> <slug>.
disable-model-invocation: true
---

# /worktree-start

Arguments: `<feature|bugfix> <slug>` or `<feature|bugfix>/<slug>`, for example `bugfix bug-batch-1` or `bugfix/bug-batch-1`. The slug is lowercase words joined by hyphens. Missing or malformed arguments: say what the command expects and stop.

The worktree lives at `../<repo>-<slug>` on a new branch `feature/<slug>` or `bugfix/<slug>`, where `<repo>` is the main checkout's folder name. The main session drives it by path. No session opens inside it, and it holds no copies of the harness's private files.

The verify skill's `WORKTREE.md` holds what this app needs beyond git. When the verify skill has no such file, skip the steps that name it and say so in the report.

Run each step in order. A failed step stops the run and reports what already exists, so the user can clean up.

## 1. Check where this is running

`git rev-parse --git-dir` and `git rev-parse --git-common-dir` print the same path in the main checkout and different ones in a linked worktree. When they differ, say "This is not the main checkout" and stop.

## 2. Enforce the limit of two

Each worktree runs its own copy of the app, so at most two run at once. List the linked worktrees with `git worktree list --porcelain`: every `worktree` line except the main checkout's is one.

With two already, create nothing. Name both (folder and branch) and ask whether to start a third anyway. Go on only when the user says yes in this conversation. Otherwise stop.

## 2b. Allow one schema-changing worktree

Two worktrees that both change the database schema produce clashing migrations, so only one runs at a time. Read the `Schema change:` line (`yes` or `no`) of each running worktree's note and of the new work's note with the Obsidian MCP. The note is `Feat_<slug>_planning.md` for a feature, or `Fix_<slug>.md` when it exists. A note that is missing or has no such line counts as `no`, and the step says which one it assumed.

When the new work is `yes` and a running worktree is `yes`, create nothing. Name that worktree (folder, branch and note) and stop. This one has no override. Otherwise go on.

## 3. Refuse what already exists

- The folder `../<repo>-<slug>` exists: stop and name it.
- `git show-ref --verify --quiet refs/heads/<type>/<slug>` succeeds: stop and name the branch.

## 4. Create the worktree

`git worktree add -b <type>/<slug> ../<repo>-<slug>` branches from the committed `HEAD` of `main`. Uncommitted work in `main` isn't carried over, so mention that when `git status --porcelain` in main isn't empty.

Work in it with `git -C ../<repo>-<slug>` or `cd ../<repo>-<slug> &&`. Don't leave the shell's working directory there afterwards, because the main session stays in the main checkout.

## 5. Prepare the app and copy its data

Follow the verify skill's `WORKTREE.md`, "Prepare" and then "Copy the data".

## 6. Check and report

Run `git -C ../<repo>-<slug> status --porcelain`. It should print nothing. If it prints something, show it and say which path was unexpected.

End with these lines and nothing after them:

```
Worktree: <the worktree's absolute path>
Branch: <type>/<slug>
```

The work continues in this session, using the folder by path.
