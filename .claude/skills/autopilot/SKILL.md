---
name: autopilot
description: Run one named phase of a planning note end to end: preflight, each task per implementing-tasks, then stop at the phase's Demo with uncommitted changes. Invoke as /autopilot <phase>.
disable-model-invocation: true
---

# Autopilot

The user hands you one **phase** of `Feat_{slug}_planning.md` to run without a yes per task. This lifts the yes in harness.md "How changes land" for the files that phase's tasks name, for this phase only, and ends at the phase's **Demo**. Every other rule still applies.

**App checks follow the app.** The smoke test, the full test suite and the verify skill's checks for `[Live]` apply when the phase's tasks change the app code; the check command runs once, in the feature's acceptance task. Otherwise use the checks the planning note's conventions name (e.g. a `UT` suite, `[Live]` as the real command's run), and record the baseline from wherever those files live.

## 0. Preflight

- The argument names one phase. Missing or ambiguous: ask and stop.
- The planning note passed review, and every phase in this phase's **Blocked by** is ticked done.
- The acceptance phase starts only when `Feat_{slug}_review` exists with status `done`. A missing or open review note is a blocker: tell the user the review session comes first.
- The phase starts in a session that hasn't run one yet. If this session already ran a phase to its Demo, run `/preserve` and hand over its `/recall` line: a phase needs the room for its Demo and report.
- Record `git status --porcelain` as the baseline, so the end report separates this phase's changes from work already in progress. If it covers an earlier phase, ask whether to commit that first: a phase should start from a committed Demo.
- If the phase has `[Live]` tasks that change the app code, smoke-test first. Run `.claude/skills/autopilot/scripts/src-unchanged.sh check`. `same`: the last green Demo ran on this app code, so run only the verify skill's Doctor. `changed`: run the verify skill's Smoke test. Broken → stop and report before task 1. When the smoke test was skipped and the first `[Live]` Verify fails, run it before blaming the task.
- Read the spec, this phase, `Feat_{slug}_implementation.md`, and the whole `implementing-tasks` skill (its steps and exceptions). Also read the verify skill's `features/` note for each screen the phase touches (`features/README.md` maps them), so a check starts from the saved labels and selectors.

Done when the phase is identified, its blockers are done, the session is fresh, and the baseline is recorded.

## 1. Run each task, in order

Each task runs the `implementing-tasks` steps, from reading the task to ticking it in the planning note. Autopilot adds two things:

- **The acceptance task.** Put each of its checks on the task list as its own step (the check command, the saved checks, the golden path, each group of criteria, cleanup), so the user sees progress during a run of 20 minutes or more.
- **Context full.** When the `context-nudge` hook fires, finish and log the current task, then run `/preserve` and hand over its `/recall` line. The new session runs Preflight again and resumes at the first unticked task. Its baseline holds this phase's own earlier tasks, so it doesn't ask to commit them.

## 2. Hand back early

When `AUTOPILOT_ALL_RUN` is set, follow `headless.md` instead: a hand-back becomes a decision or a park.

Stop, report where you are, and wait for the user at any `implementing-tasks` exception whose Then column says Stop: a setback after two failed fixes, a frozen target, plan drift, a file or package no task names, or an open decision. Tasks run in order and none is skipped, so a stopped task stops the phase.

Once the user answers, log it on that task's Q&A line as `Q (hand-back) … → A …`, then carry on from that task's current step. An answer that changes the code gets its Design choices or Deviation line and the planning-note edit from `implementing-tasks` steps 5 and 6.

## 3. Finish at the Demo

- Run the test command once, for the full suite.
- Run the phase's **Demo**.
- Confirm no debug logs are left.
- Cleanup: a phase Demo never runs the verify skill's Cleanup, because later phases re-use the data its checks made. Write "cleanup deferred to acceptance" in the report. The acceptance task runs it itself as its last step (`to-phases/ACCEPTANCE.md`), with no question to the user.
- Every Open check due by this phase is closed or, on its first postponement, re-targeted to a later task or Demo. A check already postponed once keeps the Demo from being green: log the Demo as `not green`, name the check in the report, and wait for the user to accept it or say how to close it (`implementing-tasks`, Open checks).
- Demo green and the phase changed the app code: run `.claude/skills/autopilot/scripts/src-unchanged.sh mark`, so the next phase's Preflight can skip its smoke test.
- Report: the Demo result, tasks done, Deviations, review judgement calls, open checks, and the files changed since the baseline. Add a suggested commit (the `commit-message` skill, as a runnable `git commit` command). The user commits.
- **Read these first**: up to 3 hunks where the phase's risk sits (logic no test covers, a deviation from the plan, a judgement call the review flagged — at least one from review, if any were flagged), each as `file:line` plus one line on why. These are what to understand before committing; Verify and review cover the rest.
- Append a session section to today's `Diary_` (template fields, including **State**), linking the implementation note instead of repeating task details.

Then STOP. The next phase starts only when the user says so. After the last code phase, the report ends with: "Next: review session. Start a fresh session with `/recall {slug}`." After the review is done, the acceptance phase follows.
