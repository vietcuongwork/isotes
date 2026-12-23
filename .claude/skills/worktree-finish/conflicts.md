# Handling a merge conflict

Read this when `git -C ../<repo>-<name> merge --no-edit main` stops with a conflict. The merge stays in progress in the worktree. Nothing is committed, pushed or aborted for the user.

1. List the conflicted files: `git -C ../<repo>-<name> diff --name-only --diff-filter=U`.
2. Take one file at a time, in that order. For each, show both sides:
   - The conflict hunks, with `<<<<<<<`, `=======` and `>>>>>>>` markers as git wrote them (`git -C ../<repo>-<name> diff -- <file>`).
   - What `main` changed in that file (`git log --oneline main --not <branch> -- <file>`) and what the branch changed (`git log --oneline <branch> --not main -- <file>`), so the user sees why each side moved.
3. Propose one resolution for the file: the text that should replace the hunk, and one sentence on why. Never apply it yet.
4. Wait for the user's yes on that file. On a yes, write the resolved file by absolute path, then `git -C ../<repo>-<name> add <file>`. Without a yes, stop the whole run and leave the merge in progress.
5. When no conflicted files remain, run `git -C ../<repo>-<name> commit --no-edit` to finish the merge, print the new `HEAD` and its two parents (`git rev-list --parents -n 1 HEAD`), and go on.

A yes on one file isn't a yes on the next. If the user wants to give up, `git -C ../<repo>-<name> merge --abort` restores the worktree to its state before the merge. Run it only when they say so.
