# Autopilot in a run

Read this when the environment variable `AUTOPILOT_ALL_RUN` is set. It means a `/autopilot-all` driver started this session as a headless stage, and nobody is there to answer. Section 2 "Hand back early" changes as follows. Everything else in `autopilot` stands.

## A hand-back becomes a decision or a park

- **Decide.** A choice that is reversible and in scope gets the answer in the planning note's "Autopilot decisions" table, else the option you would recommend. Log it on the task's Q&A line as `Q (decided) … → A …`.
- **Apply.** A spec rewording, a new design token (its `DESIGN.md` line and theme line) and a backlog line are yours: make the change and log it on the task's Q&A line as `Q (decided) … → A …`. The review lists each one under "Decided by rule".
- **Park.** A frozen target (a Verify line, criterion or test assertion that looks wrong) or a descope is not yours to change: either one can turn a failure into a pass. Mark the criterion `pending your call`, leave the Verify line as written, and append a `park <what, task>` line to the run log (`$AUTOPILOT_ALL_RUN/log`). Then go on with the next task.
- **Board checks.** When the stage can't open the canvas, a board check that compared against the task's Look values is done: its Verify line says `board not read, Look values`, it opens no Open check, and the review lists it under "Checks not shown". Two runs parked three board checks each as Open checks, which kept `deferred.sh --final` from passing.

## Reading notes

Read vault notes only with the Obsidian MCP (`search_notes`, `read_note`), including notes of other features. A shell `cd vault; grep` or `awk` over several notes is bulky and the auto-mode classifier often denies it.

## The acceptance gate

In a run, the review gate (`autopilot` Preflight, and the planning note's "`Feat_{slug}_review` `done`" blocker) is met when the review stage ended `done` or `added <phase>` in `run.json` `history`. The review note stays `in-progress` until the launching session's handoff review, so don't stop on its status.

## A stuck task

- A failing Verify gets 3 fix attempts instead of 2, each reverted if it fails.
- **A file the plan doesn't name.** A fix may change up to 3 files that no task names, when a check in this phase needs it. Never a schema or migration file, and never a change that deletes or rewrites user data. A bug fix runs `diagnosing-bugs` Phase 0 with these 3 attempts. Each such file gets a regression test where a correct seam exists, or the Deviation line says why none does, and its existing tests must pass. Record it three ways: a Deviation line on the task in the implementation note, the planning task edited in place with the file named and `· changed in implementation`, and `task <task>: outside <file>, <why>` in the run log.
- After the third, take a workaround: a code change inside the files the phase names, or the criterion marked not shown with the reason. Log a `workaround` Deviation line on the task and append `workaround <task>: <one line>` to the run log.
- **A permission denial.** Retry once with a plainer form of the same action: one tool call, with no pipes, heredocs or chained commands, and Edit or Write instead of a `python3` or `sed -i` rewrite. If that is denied too, take a workaround or park the task. Never probe the denial, and never read the run folder, other runs' logs or session transcripts to study it.
- **Stop.** A fourth file the plan doesn't name, a schema or migration file it doesn't name, a data risk, or a permission denial that the plain retry, a workaround and a park all fail to get past ends the stage with the stage word `stopped: <reason>`. Make no further change.

## Finishing the phase

- Commit the green Demo: write the message in the `commit-message` format, with no `Co-Authored-By` or `Claude-Session` line, to `$AUTOPILOT_ALL_RUN/commit-msg.txt`, then run `.claude/skills/autopilot-all/commit-phase.sh <phase> $AUTOPILOT_ALL_RUN/commit-msg.txt` from the checkout the phase changed. It marks the green Demo, stages the paths in CLAUDE.md's "Commit paths" row and commits, and the driver logs the commit. Never use a raw `git commit`, never push, and never open a pull request.
- Skip "fresh session" in Preflight and "the user commits" in Finish. Write no diary entry, because the launching session writes the one entry for the run.
- The run may relaunch, reset and clean up its own test environment with no question.
- End the reply with the stage word on its own last line: `done`, `continue <task>` or `stopped: <reason>`.
