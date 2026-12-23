# A worktree of isotes

What `/worktree-start` and `/worktree-finish` do for this app beyond git. The section names are fixed, because both skills name them. `<worktree>` is the worktree's folder. Run each command with it as the working directory unless a step says otherwise, and don't leave the shell there afterwards.

## Prepare

1. `mkdir <worktree>/.sim` (empty, so `warm` doesn't copy main's).
2. `stim worktree warm`. It copies the ignored files the worktree lacks, such as `node_modules`. Stim's `worktree.exclude` setting keeps it from copying the private files, so a new private file or folder needs an entry there.
3. `stim settings set maintenance.keep true --scope workspace`, before the first boot. Without it, Stim's memory-pressure cleanup can idle the new worktree while it boots, and Stim removes a worktree with no commits of its own after 2 hours idle. A kept worktree stays running until `/worktree-finish`.
4. `stim ios` with `run_in_background: true`, and act on its completion notice. A first boot alone can take Stim's full 10-minute wait, which is the whole Bash timeout, and a native build that misses the cache adds 5 to 6 minutes. The step is done only when the output has no `failed` line. A Booted simulator isn't enough: Stim may adopt a parked simulator from an earlier worktree, and the app still installed there can predate a native module added since.
   On `STIM_NO_DEVICE`, read the simulator's state with `xcrun simctl list devices | grep 'stim-isotes-<slug>'`. A boot can finish after Stim gives up, so when it reads Booted, run `stim ios` once more; it skips the boot and installs the cached build. When it reads Booting or Shutdown, stop and report what exists and the memory pressure Stim printed. A third `stim ios` needs the user's yes. Don't run `stim gc --delete` or Stim Desktop's "Free Disk Space" after a failed boot: at high pressure they idle this new worktree and free disk, not memory.

## Copy the data

The worktree's simulator starts with an empty database. Copy main's, so trips and expenses are there to test with. `isotes.db` is the only file to copy, because both databases use delete-journal mode.

1. Read both simulators with `.claude/skills/verify-isotes/scripts/sim-env.sh`, run once in the main checkout and once in the worktree. It stops when a simulator isn't booted. Stop the run when main's is not booted, and say that the copy was skipped.
2. Find each data folder with `xcrun simctl get_app_container <udid> com.anonymous.isotes data`. The database is `<folder>/Documents/SQLite/isotes.db`.
3. Stop the copy when a file ending in `-journal` sits beside main's database, because a write is in flight. Say so and tell the user to rerun the copy once the app is idle.
4. `xcrun simctl terminate <worktree udid> com.anonymous.isotes`, then `cp` main's `isotes.db` over the worktree's. When the app has already stopped, `terminate` exits with "found nothing to terminate"; that is not a failure, so go on with the copy.
5. Relaunch with main's `.claude/skills/verify-isotes/scripts/app.sh relaunch`, run in the worktree so it drives the worktree's simulator. It prints `ready`. The app logs `[lifecycle] ready` in the worktree's Stim log folder (`SIM_LOG_DIR`).
6. Compare `select count(*) from trips` and `select count(*) from expenses` on both with `db.sh` (also run per checkout), and run `pragma integrity_check` on the worktree, which prints `ok`. Never stop or relaunch main's app.

## Run saved checks

A note names a check by its file in `.claude/skills/verify-isotes/flows/`. Run each in the worktree, so `sim-env.sh` picks the worktree's simulator: `.claude/skills/verify-isotes/scripts/flow.sh .claude/skills/verify-isotes/flows/<flow>.yaml`. Save the whole output to a file and read the `Running on` line from its first lines, because Maestro prints it before anything else and a `tail` cuts it. Quote that line, which names the worktree's simulator (`stim-isotes-<slug>`), never `stim-isotes`.

## Before removing

Stop if a Claude session works inside the worktree. Read every `environments[].agents[].cwd` in `stim status --json`, and match it against the worktree's absolute folder, the folder itself or anything under it. A match: name the session (tool, pid and cwd), tell the user to close it and run `/worktree-finish <slug>` again, and stop. Don't match on which environment lists the session, because Stim lists the main session under every worktree it ran Stim commands in.

## Remove

1. Save the worktree's flows: `.sim/` is git-ignored, so a removal deletes them. When `<worktree>/.sim/ctr/<slug>/` exists, copy it to the main checkout's `.sim/ctr/<slug>/` (`cp -Rn`, which keeps any file main already has) and print the file count.
2. From the main checkout, run `stim worktree remove <worktree>`, never with `--force`. Stim parks the simulator. If Stim refuses, show its message and stop, leaving both branches.
3. Show the parked simulators (`xcrun simctl list devices | grep stim-parked`), at most `pool.iosParkedMax` of them.

**Removed by itself.** Stim may remove the worktree folder within 2 hours of it going idle, once its branch is pushed and its pull request is no longer open. The branches stay.
