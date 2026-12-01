# The `.sim/` folder

Git-ignored working files for simulator checks. Each part has one owner and one lifetime, so
pruning is a rule rather than a judgement. Evidence lives in the vault; everything here is
either a tool, a marker, or scratch.

| Path | For | Lives |
|---|---|---|
| `cu.sh`, `cu-mark.txt` | Relaunch the app; mark and show new Metro log lines | Permanent |
| `shotdiff.mjs` | Compare a screenshot set with a baseline (`SHOTDIFF_IGNORE=x,y,w,h` skips a box) | Permanent |
| `last-green`, `last-native-build` | `green.sh` and `doctor.sh` compare against these | Overwritten |
| `ctr/<slug>/` | A feature's check flows, rerun by `ctr.sh` | Permanent: the only copy, and `worktree-finish` copies a worktree's back |
| `baseline/<commit>/` | Screenshots a look-unchanged check compares against | Until no open feature compares against it |
| `maestro/home/` | Maestro's Java home for tree reads | Permanent |
| `maestro/<flow>-<time>/` | One `flow.sh` run | 7 days. A pass drops the system log; a failure keeps only its `isotes` lines |
| `review/<slug>-*.diff` | The diff the review agents read | Until the feature's acceptance |
| `frames/<video>/` | `frames.sh` output | Until the feature's acceptance |
| `scratch/<slug>/` | Anything else a check writes: recordings, screenshot sets, one-off logs and outputs | Until the feature's acceptance |
| `autopilot-all/<slug>/` | An `/autopilot-all` run: `run.json`, `log`, one `stage-<n>.jsonl` per stage | Until the feature's acceptance |
| `build/` | `build.sh` logs | The newest 5 |
| `backup/` | `cleanup.sh`'s database copies, for a restore | The newest 10 |

A file that fits no row goes in `scratch/<slug>/`, with `<slug>` the feature, `Fix_` or
`Debug_` slug the work belongs to. Why: sessions once made their own folders (`p4/`,
`demo-p3/`, `shots/`) and loose files at the top, which nothing pruned, and they reached
about 400 MB (2026-11-27).
