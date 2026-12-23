---
name: implementing-tasks
description: How one task of a Feat_ planning note or a Fix_ note is done, in companion mode or under /autopilot: the steps from reading the task to ticking it, and the exceptions (Open checks, Setbacks, Plan drift, Spin-offs, Frozen targets). Read before the first task of a feature or Fix_ note.
---

# Implementing a task

One task, start to finish. The same steps run in companion mode (one proposal per task, harness.md "How changes land") and under `/autopilot` (no yes inside the phase). What differs between the modes is only who answers a question: the user, or in an `/autopilot-all` run the rules in `autopilot/headless.md`.

## Steps

**1. Read the task.** Its prose, How it works, Signature or Props, its tag (`[TDD]` or `[Live]`), its seams and its Verify line. Before the first task of a note, read this whole skill once.
Principles: none.

**2. Red first: the check before the code.** `[TDD]`: write the failing test now, with the `tdd` skill, and run it. `[Live]`: the Verify line is the test; run it on the unchanged app, where it shows the old behaviour. Log what it gave. A check that already passes here is wrong: fix the check before the code.
- A seam listed in the task counts as confirmed.
- A Verify with two halves that need opposite states: see Exceptions, "Two-state Verify".
Principles: sequence-verifiable-units, test-behavior-not-implementation.

**3. Write the change.** Only the files the task names. Run the task's own test file after each file, when there is one.
- In companion mode the task is one proposal, ending with a short "Design choices" list of decisions the plan doesn't record (skip it when there are none).
- A `[Live]` task that adds logic still gets unit tests.
Principles: laziness-protocol, subtract-before-you-add.

**4. Verify green.** Run the task's Verify line again on the real thing: the verify skill for app code, otherwise the real command. Log evidence for each item: a quoted value, a stored row, a value read from the screen, a test name. Inert infrastructure tasks get a quick regression check. The check command runs once, in acceptance.
Principles: prove-it-works.

**5. Log the task** in the implementation note, in the template's fields only.
- Went exactly to plan: one line, its title with `· as planned`, and its Verify.
- Otherwise: Verify, then Q&A (every question put to the user, an autopilot hand-back as `Q (hand-back) … → A …`), Design choices (what the plan didn't cover), Change (only the part that differs from the plan) and Deviation, each only when there is one.
- Done when every hunk in the task's diff that changes behaviour, and that the task's How it works, Signature and Props don't describe, has a Design choices or Deviation line. Twice a review found code no log line named. Extra test cases in a test file the task names, and comment text, need no line.
Principles: none.

**6. Keep the plan matching the code, then tick.** When a Change, Design choices or Deviation line means the code differs from the planned text, edit that task in the planning note in place, prose and code blocks both, and add `· changed in implementation` to its title. The why stays on the implementation note's line. Then tick the task.
Principles: none.

## Exceptions

Each one starts from a step above and says where you go next.

| From step | When | Do | Then |
|---|---|---|---|
| 2 | A Verify has halves that need opposite states (a note present and absent) | Run the half that needs the thing missing before the step that creates it | Back to 2 |
| 2 or 4 | A Verify line, acceptance criterion or test assertion looks wrong | **Frozen target.** Never weaken or delete it to make the task pass. Say so and get the user's OK; log the OK on the Deviation line | Stop until the OK |
| 4 | A Verify item can't be done yet (it needs a later task's code, or data the app doesn't have) | **Open check.** Add it to the implementation note's Open checks with the task or Demo that will close it. It may be postponed once; again needs the user's OK. `scripts/deferred.sh <slug>` lists them at each Demo | On to 5 |
| 4 | Verify fails, or a crash, a wrong assumption, a tool that misbehaves | **Setback.** Run `diagnosing-bugs` if the cause isn't obvious (two quick fixes, each reverted if it fails, then a log). Write `Debug_` or `Learn_` as soon as the cause is known, without asking, and link it from the Deviation line. Unresolved: keep it on the Deviation line | Fixed: back to 3. Two fixes failed: write down the premise they shared (attack-the-premise), then stop and ask |
| 4 | The failure is something a check moved off an earlier task would have caught | **Caught late.** The fixing task's Deviation line says `caught late, check deferred from T{n}`. `/retro` counts these | On to 5 |
| 3 or 4 | A finding changes what later tasks build | **Plan drift.** Record the detail by size (Deviation line, `Debug_`, or an `Investigate_` chain), then fix the planning note in place with `(found in T{n}, see [[…]])`. A newly found task goes right after its parent task's last sub-bullet. A spec-level change also updates the spec and stops for review | Companion: stop if the spec changed, else on. `/autopilot`: stop and hand back |
| any | A problem this feature doesn't need | **Spin-off.** Add it to the planning note's "Out of scope, flagged" list, never only the diary. Still open when the feature closes: move it to `Tasks_backlog.md` | On, unchanged |
| 3 | The next change needs a file no task names, or a package the plan doesn't list | Ask (companion), or hand back (`/autopilot` §2; in a run, `headless.md` "A stuck task") | Stop |
| 1 to 4 | The plan or spec leaves a decision open and you are below 90% sure of the answer | **Open decision.** Ask with a `grilling` round; never fill it with a guess. Log the answer on the Q&A line | Stop until answered |

**Deviation line format.** During implementation it starts `**Deviation:**` with no label and says what the plan said, what the code does, and why. The review session adds the labels, because three of six features left labels out under task load and the review re-derived them anyway. `Fix_` notes keep unlabelled lines.

**Closing a note.** A `Fix_` note's last task and a Small bug's fix check for backlog items that link to them. Fixes with no link are ticked by hand.
