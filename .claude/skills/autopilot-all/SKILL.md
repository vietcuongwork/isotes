---
name: autopilot-all
description: Run every remaining stage of an approved feature (code phases, review, acceptance, retro) as headless claude -p sessions started by a detached driver, and report once at the handoff. Invoke as /autopilot-all <slug>, /autopilot-all status <slug> or /autopilot-all stop <slug>.
disable-model-invocation: true
---

# Autopilot all

Spec: `[[Feat_autopilot-all_spec]]`. Plan: `[[Feat_autopilot-all_planning]]`. A session can't change its own model, so this session doesn't run the stages. It writes a stage list into `run.json`, starts a detached driver, and then only watches.

## Forms

| Form | Does |
|---|---|
| `/autopilot-all <slug>` | Preflight, build `run.json`, start the driver, watch |
| `/autopilot-all status <slug>` | Print stage, state, elapsed time and last milestone from `run.json` and `log` (Phase 2) |
| `/autopilot-all stop <slug>` | End the stage session and the driver, set `stopped (user)` (Phase 2) |

## Run folder

`.sim/autopilot-all/<slug>/` in the main checkout (git-ignored, row in `verify-isotes/SIM.md`):

- `run.json`: the state, described below.
- `log`: one line per milestone, each starting with its kind (`stage`, `task`, `workaround`, `park`, `commit`, `run end`). The watcher greps on that first word.
- `stage-<n>.jsonl` and `stage-<n>.err`: stream-json output and stderr of stage `n` (1-based).
- `driver.out`: the driver's own output.

`run.json` fields:

| Field | Meaning |
|---|---|
| `slug`, `branch`, `worktree` | Feature slug, the planning note's Branch value, the worktree path or empty |
| `cwd` | The main checkout, where every stage runs |
| `state` | `queued`, `running`, `done` or `stopped` |
| `stage` | 1-based number of the current stage, or of the next one to run |
| `stages` | `[{name, prompt, model, effort}]`, in run order |
| `pid`, `stage_pid` | The driver's pid (the driver writes it) and the running `claude -p` pid |
| `started` | Start time, ISO 8601 |
| `continues` | How many `continue` words in a row the current task has had |
| `history` | One `{stage, name, word, cost, secs, exit}` per finished stage |
| `reason` | Why the run is `stopped`, set only then |

Stage word: the last line of a stage's result text is `done`, `continue <task>`, `added <phase>` or `stopped: <reason>`. The driver reads only that line.

## Launcher steps

1. **Preflight.** Added in Phase 4.
2. **Build `run.json`.** Read the planning note with the Obsidian MCP. One stage per code phase not ticked done (prompt `/autopilot <phase>`), then `review`, `acceptance` and `retro`, each with its prompt and the model and effort from the table in `~/.claude/commands/recall.md` step 7. The driver never reads the vault. Set `state` to `queued`, `stage` to 1, `continues` to 0, `history` to `[]`.
3. **Start.** Run `start.sh <run-dir>`. It starts the driver detached and holds `caffeinate` for the run's length.
4. **Watch.** Arm both, in this order:
   - Monitor on `tail -F <run-dir>/log | grep --line-buffered -E '^(stage|task|workaround|park|commit|run end)'` with `timeout_ms` 1800000. The cap is 30 minutes, so re-arm it on each expiry while `state` is `running`.
   - One Bash command with `run_in_background` that loops until `state` is `done` or `stopped`, then prints the final state. Its completion wakes this session for the handoff.
5. **Say what closing does.** Closing this session loses the live lines and the wake-up, not the run: `/autopilot-all status <slug>` reads `run.json` from any session. A closed lid on battery pauses the run, because `caffeinate` can't prevent that. Don't edit or commit in the main checkout during a `Branch: main` run.

## Dry run

`dry-run.sh <scenario>` builds a scratch repo and a stub `run.json` (haiku at low effort, a few cents per run) so the driver can be tested without a feature. Scenarios: `ok`.
