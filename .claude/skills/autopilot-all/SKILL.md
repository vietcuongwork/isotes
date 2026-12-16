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
- `log`: one line per milestone, each starting with its kind (`stage`, `task`, `workaround`, `park`, `commit`, `run end`). The handoff greps on that first word, and `status.sh` prints the last line.
- `stage-<n>.jsonl` and `stage-<n>.err`: stream-json output and stderr of stage `n` (1-based). A resume or a usage-limit retry writes `stage-<n>-a<k>.jsonl` and `.err` for its `k`-th extra session.
- `driver.out`: the driver's own output.

`run.json` fields:

| Field | Meaning |
|---|---|
| `slug`, `branch`, `worktree` | Feature slug, the planning note's Branch value, the worktree path or empty |
| `cwd` | The main checkout, where every stage runs |
| `state` | `queued`, `running`, `done`, `stopped` (hard stop, with `reason`), `stopped (user)` or `stopped (usage limit)` |
| `stage` | 1-based number of the current stage, or of the next one to run |
| `stages` | `[{name, prompt, model, effort, code}]`, in run order. `code: true` marks a code-phase stage: when it ends `done`, the driver logs `commit <sha> <name>` if HEAD moved in the worktree (or the main checkout), else `park no Demo commit for <name>` when the tree has uncommitted changes and `no change to commit <name>` when it's clean. The driver never pushes |
| `pid`, `stage_pid` | The driver's pid (the driver writes it) and the running `claude -p` pid |
| `started` | Start time, ISO 8601 |
| `continues`, `last_task` | How many `continue` words in a row the task `last_task` has had. A third in a row is a hard stop. Both reset on a `done` stage |
| `history` | One `{stage, name, word, cost, secs, exit}` per finished stage |
| `reason` | Why the run is `stopped`, set only then |

Stage word: the last line of a stage's result text is `done`, `continue <task>`, `added <phase>` or `stopped: <reason>`. The driver reads only that line.

## Launcher steps

1. **Preflight.** Create nothing until every check passes. Each refusal is one line, `refuse: <reason>`, and the run stops there.
   - Read `Feat_<slug>_planning.md` with the Obsidian MCP. Refuse when it has no `Branch:` line under the Goal, or when the line is neither `main` nor `feature/<slug> (worktree)`.
   - For a worktree branch, read this note's `Schema change:` line and the `Schema change:` line of each running worktree's note, the way `/worktree-start` step 2b does (`git worktree list --porcelain`, every entry except the main checkout; the note is `Feat_<name>_planning.md`, or `Fix_<name>.md` when it exists). A missing note or line counts as `no`, and the refusal says which one it assumed. Refuse when both are `yes`, naming the other worktree (folder, branch and note).
   - Run `preflight.sh <slug> /Users/admin/repository/vault/isotes/Feat_<slug>_planning.md`. It refuses when the planning note has no approved Plannotator copy, when `pnpm plan:check --autopilot` doesn't print `plan:check ok`, or when `run.json` already says `running` with a live driver pid.
2. **Worktree.** Only when the Branch line is `feature/<slug> (worktree)`. Run `~/.claude/skills/worktree-start/SKILL.md` steps 1 to 6 yourself for `feature <slug>`, and skip steps 4.3 to 5 (warm, `stim ios`, keep setting, database copy) in a dry run, which has no isotes package. The worktree is `../isotes-<slug>` on branch `feature/<slug>`. Put its absolute path in `run.json` `worktree`, so the driver passes `--add-dir` and reads commits there. With `Branch: main`, `worktree` stays empty.
3. **Build `run.json`.** Read the planning note with the Obsidian MCP. One stage per code phase not ticked done (prompt `/autopilot <phase> <slug> (Feat_<slug>_planning)`, `code: true`; a headless stage has no context to name the feature from), then `review`, `acceptance` and `retro`, each with its prompt and the model and effort from the table in `~/.claude/commands/recall.md` step 7. The review and retro prompts name the feature. The review prompt also says: "Applying each finding's decided fix to the files it names, with Edit or Write, is this stage's job and is authorized." The retro prompt says: "Writing the proposals and the patches under .sim/retro/<slug>/ is this stage's job and is authorized." Without that sentence the auto-mode classifier has often read a review stage's source edits as beyond the ask. The driver never reads the vault. Set `state` to `queued`, `stage` to 1, `continues` to 0, `history` to `[]`.
4. **Start.** Run `start.sh <run-dir>`. It starts the driver detached and holds `caffeinate` for the run's length.
5. **Wait.** One Bash command with `run_in_background` that loops until `state` is `done` or starts with `stopped`, then prints the final state. Its completion wakes this session for the handoff. Arm no Monitor: each log line it delivers is a full turn over this session's context (22 to 86 turns, $2 to $7 a run), and the status line shows the run's stage and cost from `run.json` without a turn.
6. **Say what closing does.** Closing this session loses the wake-up for the handoff, not the run: the status line of any isotes session shows the stage, and `/autopilot-all status <slug>` reads `run.json` from any session. A closed lid on battery pauses the run, because `caffeinate` can't prevent that. Don't edit or commit in the main checkout during a `Branch: main` run.

7. **Handoff.** Runs when the wake-up reports `done`.
   - Open the reviews in Plannotator, in the background with `run_in_background`, and don't poll them: the handoff diff (`git diff --no-index <approved copy> <planning note> | plannotator review --patch-file -`), the review note (`plannotator annotate <review note>`), and, when `.sim/retro/<slug>/` holds patches, the retro's changes (`cat .sim/retro/<slug>/*.patch | plannotator review --patch-file -`). Address what each returns. A retro change the user rejects is undone with its patch (`patch -R`). Delete `.sim/retro/<slug>/` once that review closes.
   - Print, in this order: the review's "Needs you" list with each `park` and `workaround` log line, the review's "Fixed" and "Decided by rule" counts, the retro section of the review note, the commits (each `commit` log line), and a `whats-next` recommendation.
   - Bring the review note up to date with the stages that ran after it: add the rows `run.json` `history` has that its Cost and time table lacks (the review's own last attempt, acceptance, retro) and fix the Total; after each Open check or finding acceptance left open, add "still open after acceptance: <the park line's reason>". Don't change a finding's decision.
   - Write the run's one diary entry, linking the four notes. The stages wrote none.
   - On `stopped`, print the `done:` and `not done:` lines from the log and the stage to rerun instead of the list above.

## Dry run

`dry-run.sh <scenario>` builds a scratch repo and a stub `run.json` (haiku at low effort, a few cents per run) so the driver can be tested without a feature. Scenarios: `ok`, `continue`, `continue3`, `crash`, `crash2`, `limit`, `limit-forever`, `hardstop`, `branch-main`, `branch-nocommit`, `branch-worktree`, `handoff` (the three `branch-` ones have code stages that commit, or don't, in the scratch `main` or in a `feature/stub` worktree). The crash scenarios need `dry-kill.sh <run-dir> 2 <times>` running beside the driver, which kills the stage's `claude` 5 s after each start. The limit scenarios set `AUTOPILOT_ALL_RETRY_SECS=5` (and `AUTOPILOT_ALL_RETRY_MAX=12` for `limit-forever`).

## Driver rules

- `continue <task>`: the same stage runs again in a fresh session. The third `continue` on one task in a row is a hard stop.
- No `result` event (killed, crashed): one `--resume` of the same session. A second miss is a hard stop.
- A last line that isn't a stage word and matches `LIMIT_PATTERN` in `driver.sh` is a usage limit: wait `AUTOPILOT_ALL_RETRY_SECS` (1800) and rerun, until the waits pass `AUTOPILOT_ALL_RETRY_MAX` (21600), then `stopped (usage limit)`.
- Any other non-stage-word last line, or an error result, is a hard stop.
- A hard stop sets `stopped`, keeps commits, and logs `run end stopped: <reason>`, `done: <stages>` and `not done: <stages>`.
- `.claude/hooks/autopilot-context.sh` runs only when `AUTOPILOT_ALL_RUN` is set. From 300K context it tells the stage to finish its task and end with `continue <next task>`.
