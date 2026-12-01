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
| `/autopilot-all status <slug>` | Run `status.sh <slug>`: stage, state, elapsed time and last log line. Prints `no run for <slug>` and exits 1 when there is no run folder |
| `/autopilot-all stop <slug>` | Run `stop.sh <slug>`: ends the driver, then the stage session, and sets `stopped (user)` |

## Run folder

`.sim/autopilot-all/<slug>/` in the main checkout (git-ignored, row in `verify-isotes/SIM.md`):

- `run.json`: the state, described below.
- `log`: one line per milestone, each starting with its kind (`stage`, `task`, `workaround`, `park`, `commit`, `run end`). The watcher greps on that first word.
- `stage-<n>.jsonl` and `stage-<n>.err`: stream-json output and stderr of stage `n` (1-based). A resume or a usage-limit retry writes `stage-<n>-a<k>.jsonl` and `.err` for its `k`-th extra session.
- `driver.out`: the driver's own output.

`run.json` fields:

| Field | Meaning |
|---|---|
| `slug`, `branch`, `worktree` | Feature slug, the planning note's Branch value, the worktree path or empty |
| `cwd` | The main checkout, where every stage runs |
| `state` | `queued`, `running`, `done`, `stopped` (hard stop, with `reason`), `stopped (user)` or `stopped (usage limit)` |
| `stage` | 1-based number of the current stage, or of the next one to run |
| `stages` | `[{name, prompt, model, effort}]`, in run order |
| `pid`, `stage_pid` | The driver's pid (the driver writes it) and the running `claude -p` pid |
| `started` | Start time, ISO 8601 |
| `continues`, `last_task` | How many `continue` words in a row the task `last_task` has had. A third in a row is a hard stop. Both reset on a `done` stage |
| `history` | One `{stage, name, word, cost, secs, exit}` per finished stage |
| `reason` | Why the run is `stopped`, set only then |

Stage word: the last line of a stage's result text is `done`, `continue <task>`, `added <phase>` or `stopped: <reason>`. The driver reads only that line.

## Launcher steps

1. **Preflight.** Added in Phase 4.
2. **Build `run.json`.** Read the planning note with the Obsidian MCP. One stage per code phase not ticked done (prompt `/autopilot <phase>`), then `review`, `acceptance` and `retro`, each with its prompt and the model and effort from the table in `~/.claude/commands/recall.md` step 7. The driver never reads the vault. Set `state` to `queued`, `stage` to 1, `continues` to 0, `history` to `[]`.
3. **Start.** Run `start.sh <run-dir>`. It starts the driver detached and holds `caffeinate` for the run's length.
4. **Watch.** Arm both, in this order:
   - Monitor on `tail -F <run-dir>/log | grep --line-buffered -E '^(stage|task|workaround|park|commit|run end)'` with `timeout_ms` 1800000. The cap is 30 minutes, so re-arm it on each expiry while `state` is `running`.
   - One Bash command with `run_in_background` that loops until `state` is `done` or starts with `stopped`, then prints the final state. Its completion wakes this session for the handoff.
5. **Say what closing does.** Closing this session loses the live lines and the wake-up, not the run: `/autopilot-all status <slug>` reads `run.json` from any session. A closed lid on battery pauses the run, because `caffeinate` can't prevent that. Don't edit or commit in the main checkout during a `Branch: main` run.

## Dry run

`dry-run.sh <scenario>` builds a scratch repo and a stub `run.json` (haiku at low effort, a few cents per run) so the driver can be tested without a feature. Scenarios: `ok`, `continue`, `continue3`, `crash`, `crash2`, `limit`, `limit-forever`, `hardstop`. The crash scenarios need `dry-kill.sh <run-dir> 2 <times>` running beside the driver, which kills the stage's `claude` 5 s after each start. The limit scenarios set `AUTOPILOT_ALL_RETRY_SECS=5` (and `AUTOPILOT_ALL_RETRY_MAX=12` for `limit-forever`).

## Driver rules

- `continue <task>`: the same stage runs again in a fresh session. The third `continue` on one task in a row is a hard stop.
- No `result` event (killed, crashed): one `--resume` of the same session. A second miss is a hard stop.
- A last line that isn't a stage word and matches `LIMIT_PATTERN` in `driver.sh` is a usage limit: wait `AUTOPILOT_ALL_RETRY_SECS` (1800) and rerun, until the waits pass `AUTOPILOT_ALL_RETRY_MAX` (21600), then `stopped (usage limit)`.
- Any other non-stage-word last line, or an error result, is a hard stop.
- A hard stop sets `stopped`, keeps commits, and logs `run end stopped: <reason>`, `done: <stages>` and `not done: <stages>`.
- `.claude/hooks/autopilot-context.sh` runs only when `AUTOPILOT_ALL_RUN` is set. From 300K context it tells the stage to finish its task and end with `continue <next task>`.
