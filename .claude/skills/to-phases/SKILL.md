---
name: to-phases
description: Break a reviewed feature spec into vertical-slice phases, each ending on a Demo and declaring its blockers and seams, then into small tasks, written as the planning note. Use at Feature Planning Step 2.
---

# To Phases

Turn a reviewed `Feat_{slug}_spec.md` into **phases**: tracer-bullet vertical slices, each one ending on a **Demo**, each broken into small tasks. A phase is the unit you and the user check together; a task is the unit of one proposal, which `implementing-tasks` runs.

## 1. Read

- The spec: numbered user stories, acceptance criteria, testing decisions.
- `GLOSSARY.md` (if it exists) for names, and the accepted ADRs in the area you're touching (`documentation/adr/README.md`).
- The code each user story touches, and its history: `git log --oneline -10 -- <files>`, and the `Debug_` and `Feat_` notes that name those files (`grep -l` over the vault). Look for prefactoring: "make the change easy, then make the easy change."
- Each outside artifact a task will write to or copy from (a design canvas, a board): open it from the place the implementing session will read it (its claude.ai canvas, linked from `CANVASES.md`), confirm the named board or file is there, and copy the values a board check compares (bounds, type roles, colors) into the task's Look line as its fallback. Planning twice named a board the implementing session couldn't use: once a canvas with no matching board, once a canvas outside the connector's project, which parked three board checks.

Done when, for every user story, you can name the modules it touches, from where its data lives to where the user sees it, and every outside artifact a task names is confirmed by file name. A story may touch one layer or many; the feature's scope decides.

Principles: none.

## 2. Draft the phases

<phase-rules>

- **Vertical**: a phase cuts a narrow but complete path through every layer its behaviour needs, and ends on a **Demo**: what the user can see working in the app, or a named test run for a logic-only phase. A phase with no Demo is a horizontal slice; re-cut it.
- **Tracer bullet first**: the first feature phase is the thinnest end-to-end path; later phases widen it.
- **Prefactoring first**: Phase 0 holds the prefactors. Its Demo is "behaviour unchanged": a regression check of what it touches. It also proves readiness: the baseline is committed, and every seam a later phase names has at least one passing example test.
- **One session**: a phase fits one fresh context window.
- **Wide refactors and migrations run expand–contract**: Expand (the new form beside the old, nothing using it yet; Demo = behaviour unchanged), then one Migrate phase per consumer or batch, each with its own Demo and blocked by Expand, then Contract (delete the old form), blocked by every Migrate.
- **Acceptance closes the spec**: the last phase is acceptance, a phase of its own that runs after the feature's review session (`Feat_{slug}_review`, which the planning note doesn't list). Write its one `[Live]` task by [`ACCEPTANCE.md`](ACCEPTANCE.md).

</phase-rules>

Each phase declares:

- **Demo**: the check that ends it.
- **Covers**: the user stories it delivers (`US3, US4`) and their acceptance criteria.
- **Blocked by**: the phases that genuinely gate it, or "none".
- **Seams**: the test seams it covers, taken from the spec's testing decisions, or "none (Live only)".

Done when every phase declares all four and passes every phase rule.

Principles: sequence-verifiable-units (each phase ends on a Demo before the next builds on it), foundational-thinking (types and data that later phases share land in Phase 0 or the tracer bullet, before the screens that use them), outcome-oriented-execution (a rewrite or migration phase ends on a checkable outcome, as expand–contract does).

## 3. Quiz the user

Present the phase list only, no tasks yet: number, title, Demo, Covers, Blocked by. Ask, as one grilling round with a recommended answer for each:

1. Granularity: is any phase too coarse or too fine? Merge or split?
2. Blocked by: does each phase depend only on phases that genuinely gate it?
3. Coverage: does every user story land in exactly one phase?

Iterate until the user approves the phase list. When the user intends a headless run (`/autopilot-all`), run one more grilling round with each question the run would otherwise ask: open UI choices, tie-breaks a Verify line can't settle, and which saved flows to update. Write each answer, with the recommended option marked, into the planning note's `## Autopilot decisions` table. A run follows these answers and never stops to ask.

Then ask: "Companion, or should I write the tasks myself?"

- **Write them yourself:** go to step 4.
- **Companion:** follow [`companion.md`](companion.md), then go to step 4, which adds the tags, **Verify** lines and criterion numbers to what the rounds produced.

Principles: none.

## 4. Break each phase into tasks

Read [`phase-formats.md`](phase-formats.md) before the first task: how a task is written, its tags and order, and its **Verify** line (red state, unknowns, temporary seams, flows, board checks). Read `PLANNING.md` in the verify skill's folder too: this app's test seams, and what its Verify lines must allow for. Inside each approved phase, each task is as small as possible, non-breaking, revertible alone, tagged, with a **Verify** line and `Blocked by` where needed. Tasks may be one file each; the phase carries the vertical slice.

Done when:

- every acceptance criterion in the spec traces to a task, with that task's number in the criterion's `verified by` (`Live (T12)`), and every phase's last task ends on its Demo;
- each behaviour a criterion or Demo Verify line names (a tap that changes state, a close, a save) appears in the body of the task that builds it, not only in the task that checks it;
- a criterion with several clauses or cases ("add, edit or delete", "today as the biggest day") is split, each with a fixture where it holds and a Verify line that reads it: reviews of six features found a traced criterion checked only on its first clause;
- every Verify line that checks new behaviour names its red state, and every Verify command that reads what exists today carries what it printed while planning.

Principles: model-the-domain (a task with stateful or branching logic names its states and the events between them in How it works, rather than a set of flags).

## 5. Write the planning note

Write `Feat_{slug}_planning.md` from `.claude/templates/Feat_planning_template.md`, and copy the spec's `screen/` and `area/` tags into its frontmatter `tags`. The template holds the note's layout (sections, phase header lines, the Acceptance phase); a change to that layout here updates the template too. Under the Goal, declare `Schema change: yes` or `Schema change: no`, and `Branch: main` or `Branch: feature/<slug> (worktree)`. `/worktree-start` reads the schema line, because only one schema-changing worktree runs at a time, and a headless run reads the Branch line to pick where it commits. Each phase is a section under **Task List**:

    ### Phase 2: <title>

    **Demo:** …
    **Covers:** US3, US4
    **Blocked by:** Phase 1
    **Seams:** `computeSplitRows`

    - [ ] **T5 · Helper · <what changes, in plain words> (`<name>`).** [TDD]
      - **In:** … **Out:** …
      - **Signature:** …
      - **How it works:** pseudo code
      - **Verify:** …

Then run the plan check on the note, when `CLAUDE.md` "This repo" has a row for it. It checks the facts the plan's code blocks rely on, such as imports and installed package versions. When the user intends `/autopilot-all`, also run `node .claude/skills/autopilot-all/headless-check.cjs <note>`, which fails a task whose Verify needs something a headless run can't do (computer use, a real device, Plannotator). Fix the plan until both pass, then hand back to the feature playbook's Step 2 review gate.
