---
name: verify-isotes/sim
description: Owner, purpose and lifetime of every path in the git-ignored .sim/ folder. Read before a check writes a file there.
---

# The `.sim/` folder

Git-ignored working files for simulator checks. Each part has one owner and one lifetime, so
pruning is a rule rather than a judgement. Evidence lives in the vault; everything here is
either a tool, a marker, or scratch.

| Path | For | Lives |
|---|---|---|
| `app-mark.txt` | `app.sh`'s log mark: the time of the newest Metro line | Overwritten |
| `last-green`, `last-native-build` | `autopilot/scripts/src-unchanged.sh` and `doctor.sh` compare against these | Overwritten |
| `ctr/<slug>/` | A feature's check flows, rerun by `rerun-checks.sh` | Permanent: the only copy, and `worktree-finish` copies a worktree's back |
| `baseline/<commit>/` | Screenshots a look-unchanged check compares against | Until no open feature compares against it |
| `maestro/home/` | Maestro's Java home for tree reads | Permanent |
| `maestro/<flow>-<time>/` | One `flow.sh` run | 7 days. A pass drops the system log; a failure keeps only its `isotes` lines |
| `maestro/checks-<slug>-<time>.txt` | `rerun-checks.sh`'s PASS/SKIP/FAIL summary | 7 days (`flow.sh` prunes it) |
| `review/<slug>-*.diff` | The diff the review agents read | Until the feature's acceptance |
| `frames/<video>/` | `frames.sh` output | Until the feature's acceptance |
| `scratch/<slug>/` | Anything else a check writes: recordings, screenshot sets, one-off logs and outputs | Until the feature's acceptance |
| `retro/<slug>/` | Patches an unattended retro writes for the user to apply (`retro`, `autopilot-all`) | Until the user applies or rejects them |
| `autopilot-all/<slug>/` | An `/autopilot-all` run: `run.json`, `log`, one `stage-<n>.jsonl` per stage | Until the feature's acceptance |
| `build/` | `build.sh` logs | The newest 5 |
| `backup/` | `cleanup.sh`'s database copies, for a restore | The newest 10 |
| `ctr/_old/`, `baseline/_old/`, `review/_old/` | Files from before the one-folder-per-slug rule, moved aside in the 2026-12-19 sweep | Until the user sorts or deletes them |

A file that fits no row goes in `scratch/<slug>/`, with `<slug>` the feature, `Fix_` or
`Debug_` slug the work belongs to. Why: sessions once made their own folders (`p4/`,
`demo-p3/`, `shots/`) and loose files at the top, which nothing pruned, and they reached
about 400 MB (2026-11-27).
