# After the pull request exists

SKILL.md step 10 sends the run here once step 3 has named a state. Follow the section for that state. Steps 3, 5, 6, 7 and 8 are in SKILL.md.

## Open

The pull request is open, so the user hasn't merged it yet. The only question is whether `main` moved since the branch last took it in. Read GitHub's `main` (`origin/main`), not local `main`, because local `main` may hold unpushed commits that must never reach the branch.

1. Use the `<branch>..origin/main` count from step 3 (the "behind" it printed). Step 3 already ran `git fetch origin`.
2. 0: print "Waiting: pull request <url> is open and main has not moved." Change nothing. Run no merge, no check and no push. Stop.
3. 1 or more: `main` moved. Print the count, then go on.
4. Merge it in: `git -C ../<repo>-<name> merge --no-edit origin/main`. Handle a refusal over an uncommitted file and a conflict as step 5 does (points 3 and 4 there), and never rebase.
5. Run steps 6, 7 and 8 of SKILL.md. Read `main` in them as `origin/main`. A failure stops the run with nothing pushed.
6. Push the branch: `git -C ../<repo>-<name> push origin <branch>`. The user already said yes to opening this pull request, so no new yes is needed. Uncommitted edits stay uncommitted and are not pushed. Say so when there are any.
7. Print the worktree's new `HEAD` and its parents, and `git ls-remote origin <branch>` to show the branch at that commit.

## Closed

The pull request was closed without a merge. Nothing here changes anything.

1. Print "Closed: pull request <url> was closed without a merge."
2. Give the warning in the verify skill's `WORKTREE.md` "Removed by itself", when it has one. The local and GitHub branches stay, so the work isn't lost.
3. Say how to go on: reopen the pull request with `gh pr reopen <number>`, then run `/worktree-finish <name>` again.
4. Stop. Run no merge, no check, no push and no cleanup.

## Merged

The user merged the pull request on GitHub, and that merge is the go-ahead, so cleanup asks for no yes.

1. Print "Merged: pull request <url> at <mergedAt>." Then show the merge commit: `gh pr view <number> --json mergeCommit -q .mergeCommit.oid`, then `git rev-list --parents -n 1 <oid>` and `git log -1 --format=%s <oid>`. Expect two parents and GitHub's default message, "Merge pull request #<number> from …".
2. With a folder, run the verify skill's `WORKTREE.md` "Before removing", and stop when it says so.
3. Run "Update `main`" below. Then, when `CANVASES.md` "Waiting for code" has a row for this branch, run `product-design` Port.
4. With a folder, follow `WORKTREE.md` "Remove". Without that file, run `git worktree remove ../<repo>-<name>`, never with `--force`; if git refuses, show its message, leave both branches, and stop. Without a folder (already removed), skip this point.
5. Delete the local branch with `git branch -d <branch>`. Then, when `git ls-remote --heads origin <branch>` prints a line, delete the GitHub one with `git push origin --delete <branch>`. GitHub may have deleted it at the merge already.
6. Show the result: `git worktree list`, `git ls-remote --heads origin <branch>` (empty).
7. Run "Report other open pull requests".

## Report other open pull requests

Cleanup runs this after it finishes (the Merged section). It changes nothing.

1. List open pull requests: `gh pr list --state open --json number,title,headRefName,mergeStateStatus,url`.
2. Keep those whose `headRefName` starts with `feature/` or `bugfix/`. Each one is `conflicting` when its `mergeStateStatus` is `DIRTY` (it conflicts with `main`). `UNKNOWN` means GitHub hasn't computed it yet: wait a few seconds and ask again once, then treat it as not conflicting.
3. Each one that isn't conflicting is `behind` when `gh api repos/{owner}/{repo}/compare/main...<headRefName> --jq .behind_by` prints a number above 0. Don't rely on `mergeStateStatus` being `BEHIND`, because GitHub reports that only when a branch protection rule requires branches to be up to date (without one, a behind branch reads `CLEAN`, measured 2026-11-10).
4. Print one line for each behind or conflicting pull request: its number, URL, `behind` or `conflicting`, and the command to run, `/worktree-finish <name>`, where `<name>` is the branch with its `feature/` or `bugfix/` prefix removed.
5. None behind or conflicting: print nothing.

## Update `main`

Cleanup runs this in the main checkout, right after a merge. Local `main` may have commits GitHub lacks, so the update has two routes. Uncommitted files in the main checkout stay as they are, and nothing is stashed.

1. `git fetch origin`. When `git rev-list --count main..origin/main` is 0, print "main is up to date" and stop this step.
2. Try `git merge --ff-only origin/main`. Success: print the new `HEAD` and stop this step.
3. A refusal means local `main` has commits of its own (a split). Run `git merge --no-edit origin/main`. Success: print the new `HEAD` and its parents, and say local `main` now has commits GitHub lacks, which this skill never pushes.
4. A refusal over an uncommitted file that the merge would overwrite: name the file, leave `main` as it is, and tell the user to commit or stash it. This ends the step but not the cleanup.
5. A merge conflict: list the files first (`git diff --name-only --diff-filter=U`), then run `git merge --abort`, so `main` has no merge in progress. Print the files and say local `main` was left as it was and needs the user's hand. This ends the step but not the cleanup: the worktree removal and branch deletion go on.
