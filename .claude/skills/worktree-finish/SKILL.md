---
name: worktree-finish
description: Finish a worktree from the main checkout: bring main in, run the checks and open the pull request, then clean up after the merge. Typed as /worktree-finish <name>.
disable-model-invocation: true
---

# /worktree-finish

Argument: `<name>`, the slug given to `/worktree-start`, for example `bug-batch-1`. Missing or malformed: say what the command expects and stop.

The worktree is `../<repo>-<name>`, on branch `feature/<name>` or `bugfix/<name>`, where `<repo>` is the main checkout's folder name. The verify skill's `WORKTREE.md` holds what this app needs beyond git, for step 8 and for the cleanup in `after-pr.md`.

The skill works out what to do from the worktree's state each time, so running it twice is safe.

## 1. Check where this is running

Run the check in `/worktree-start` step 1, and stop when it fails.

## 2. Find the worktree and its branch

1. In `git worktree list --porcelain`, find the entry whose folder is `../<repo>-<name>` (resolved to an absolute path). Its `branch` line gives the branch.
2. No such entry: the folder may already have been removed. Look for `refs/heads/feature/<name>` or `refs/heads/bugfix/<name>`. Found one: carry on with the branch and no folder. Found none: say there is no worktree or branch called `<name>` and stop.

## 3. Read the state

1. `git fetch origin`, then find the pull request: `gh pr list --head <branch> --state all --json number,state,mergedAt,url`. Zero rows means no pull request.
2. With a folder, run `git -C ../<repo>-<name> status --porcelain`, and count commits the branch has that `main` lacks (`git rev-list --count main..<branch>`) and the reverse (`git rev-list --count <branch>..main`). For the state Open, also count `git rev-list --count <branch>..origin/main` and print that one as "behind", because local `main` can hold unpushed commits that GitHub doesn't have.

| State | Meaning |
|---|---|
| No pull request, no uncommitted changes and 0 commits ahead of `main` | Nothing to land |
| No pull request, and uncommitted changes or commits ahead | No pull request, work to land |
| Pull request open | Open |
| Pull request merged | Merged |
| Pull request closed, not merged | Closed |

Print one line naming the state, the branch, the pull request URL if there is one, and the three counts (uncommitted paths, ahead, behind).

Reading the state changes nothing. Stop after the line when the state is "Nothing to land". The other states continue below as their steps are added.

## 4. Guard unpushed `main`

For "No pull request, work to land" only. The pull request is cut from what GitHub has, so unpushed commits on local `main` must go first.

1. Count them: `git rev-list --count origin/main..main`.
2. 0: go on.
3. 1 or more: show the count and `git log --oneline origin/main..main`, and stop. Push with `git push origin main` only when the user says yes in this conversation, then go on. Without a yes, stop.

## 5. Merge `main` into the worktree

For "No pull request, work to land" only. The worktree reaches `main` as a merge commit, so it takes `main` in with a merge. Never rebase it.

1. Use the "behind" count from step 3. 0: go on.
2. 1 or more: run `git -C ../<repo>-<name> merge --no-edit main`. Uncommitted changes the merge doesn't touch stay as they are.
3. Git refuses because an uncommitted file overlaps the merge: stop, name the file, and tell the user to commit or stash it. Don't stash for them.
4. A merge conflict: read `conflicts.md` in this skill's folder and follow it. The run goes on only once every conflicted file has the user's yes and the merge is committed.
5. Print the worktree's new `HEAD` and its parents (`git -C ../<repo>-<name> rev-list --parents -n 1 HEAD`). A fast-forward leaves one parent, which is correct for a branch with no commits of its own.

## 6. Stop on rule-file edits

For "No pull request, work to land" only. Rule files are edited on `main`, not in a worktree, so a worktree diff that touches one stops here with nothing pushed.

1. List the paths the worktree changed: `git -C ../<repo>-<name> diff --name-only main`. It compares the working tree, so uncommitted edits count, and it has no `main` changes in it because step 5 merged them in.
2. Match each path against the rule files: anything under `.claude/`, plus `GLOSSARY.md`, `.github/pull_request_template.md`, `CLAUDE.md`, `DESIGN.md`, `CANVASES.md`, `PRD.md`, `.mcp.json` and anything under `documentation/`. The last six are private and git ignores them, so they only show up if someone force-added one.
3. Any match: stop, list each matching path, and say those edits belong on `main` and that nothing was pushed. Don't move or revert them.
4. No match: go on.

## 7. Run the check command

For "No pull request, work to land" only. Nothing is pushed until this passes.

1. In the worktree, run the check command with a 600000 ms timeout.
2. A failure stops the run: show the failing output, say that nothing was pushed, and leave the worktree as it is. Don't fix it.
3. A pass: say so and go on.

## 8. Run saved checks, only when they apply

For "No pull request, work to land" only. Saved checks run on the worktree's own app, and only when both hold:

1. The worktree changed the app code: `git -C ../<repo>-<name> diff --name-only main -- <app code>` prints at least one path. It compares the working tree, so uncommitted edits count. Empty: say "No app code change, saved checks skipped" and go on.
2. A note names saved checks. Look in the vault for `Fix_<name>.md`, then `Debug_<name>.md`, then `Feat_<name>_planning.md`, with the Obsidian tools (`get_frontmatter` to probe, `read_note` to read). A Small bug has only a `Debug_` note, written once the fix is confirmed, so it exists before this run. None exists, or the note names no saved check: say "No Fix_, Debug_ or planning note names a saved check, skipped" and go on.

Then run each one as the verify skill's `WORKTREE.md` "Run saved checks" says. A check that exits non-zero stops the run: quote the failing line and say nothing was pushed. All passing goes on.

## 9. Commit, push and open the pull request

For "No pull request, work to land" only, after steps 4 to 8 passed. One yes covers all three actions.

1. Read the change: `git -C ../<repo>-<name> status --porcelain` and `git -C ../<repo>-<name> diff main`. Describe only what the diff shows.
2. Write the commit message in the `commit-message` skill's house format (`<category>: <short summary>`, one prefixed bullet per change, no `Co-Authored-By` or `Claude-Session` lines). Skip the commit when nothing is uncommitted and the branch already has its own commits, and say so.
3. Write the pull request text: copy `.github/pull_request_template.md` when the repo has one, fill each section from the diff, tick a check only after it ran in this run (the check command in step 7, a line about running the app only if step 8 ran saved checks), and delete Notes when empty. The title is the commit header. Readers of the pull request can't open the private files, so describe the change in words and name only tracked code paths: no vault notes, no `documentation/` and no `.claude/` files. End at the last section, with no tool attribution line.
4. Show the commit message and the full pull request text, then ask once for a yes. Without a yes, stop and change nothing.
5. On a yes, in this order: `git -C ../<repo>-<name> add -A` and `git -C ../<repo>-<name> commit -m "<message>"` (the pre-commit hook runs and a failure stops the run), `git -C ../<repo>-<name> push -u origin <branch>`, then `gh pr create --head <branch> --title "<header>" --body-file <file>` with the text saved to a file. Print the pull request URL.
6. Check the body: `gh pr view <number> --json body`, and run `grep -E 'Feat_|Fix_|Debug_|\[\[|documentation/|\.claude/'` over it. A match means the text broke the rule above: say so and fix the body with `gh pr edit`.

## 10. A pull request already exists

For the states Open, Merged and Closed. Read `after-pr.md` in this skill's folder and follow the section named for the state from step 3. The file also holds two steps the Merged section calls: "Report other open pull requests" and "Update `main`".
