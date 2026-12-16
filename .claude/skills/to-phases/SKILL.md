---
name: to-phases
description: Break a reviewed feature spec into vertical-slice phases, each ending on a Demo and declaring its blockers and seams, then into small tasks, written as the planning note. Use at Feature Planning Step 2.
---

# To Phases

Turn a reviewed `Feat_{slug}_spec.md` into **phases**: tracer-bullet vertical slices, each one ending on a **Demo**, each broken into the small tasks the `feature-workflow` skill's Step 2 describes. A phase is the unit you and the user check together; a task is the unit of one proposal.

## 1. Read

- The spec: numbered user stories, acceptance criteria, testing decisions.
- `GLOSSARY.md` (if it exists) for names, and the accepted ADRs in the area you're touching (`documentation/adr/README.md`).
- The code each user story touches. Look for prefactoring: "make the change easy, then make the easy change."
- Each outside artifact a task will write to or copy from (a design canvas, a board): open it from the place the implementing session will read it (the `claude_design` project its connector opens), confirm the named board or file is there, and copy the values a board check compares (bounds, type roles, colors) into the task's Look line as its fallback. Planning twice named a board the implementing session couldn't use: once a canvas with no matching board, once a canvas outside the connector's project, which parked three board checks.

Done when, for every user story, you can name the modules it touches, from where its data lives to where the user sees it, and every outside artifact a task names is confirmed by file name. A story may touch one layer or many; the feature's scope decides.

## 2. Draft the phases

<phase-rules>

- **Vertical**: a phase cuts a narrow but complete path through every layer its behaviour needs, and ends on a **Demo**: what the user can see working on the simulator, or a named Jest run for a logic-only phase. A phase with no Demo is a horizontal slice; re-cut it.
- **Tracer bullet first**: the first feature phase is the thinnest end-to-end path; later phases widen it.
- **Prefactoring first**: Phase 0 holds the prefactors. Its Demo is "behaviour unchanged": a regression check of what it touches. It also proves readiness: the baseline is committed, and every seam a later phase names has at least one passing example test.
- **One session**: a phase fits one fresh context window.
- **Wide refactors and migrations run expand–contract**: Expand (the new form beside the old, nothing using it yet; Demo = behaviour unchanged), then one Migrate phase per consumer or batch, each with its own Demo and blocked by Expand, then Contract (delete the old form), blocked by every Migrate.
- **Acceptance closes the spec**: the last phase is acceptance, a phase of its own that runs after the feature's review session (`Feat_{slug}_review`, which the planning note doesn't list). Its one `[Live]` task first runs `pnpm check` (the feature's one tsc, lint and Prettier run), then re-runs every criterion's check on the final build — a pass logged by an earlier task doesn't count — and ticks only what passes in full. A partly checked criterion stays unticked with a note on what's missing; a dropped one is marked `descoped: {reason} (user, YYYY-MM-DD)` only with the user's OK. Then it sets the spec's `status` to `done`. For a feature that changes the app (`src/`), the same task runs the vault's `Test_golden-path.md` on that build, so a regression outside the feature's own criteria still shows. It also runs every check the review note lists under "Checks not shown", and `verify-isotes/scripts/deferred.sh {slug} --final`, which exits 0 only when every moved check has its line and no Open check is unticked. Last, it greps `Tasks_backlog.md` for open items that link to this feature (`[[Feat_{slug}_…]]`) or carry one of its `screen/` or `area/` tags (`Ref_tag-pool`), and lists them beside the criteria they might satisfy. The user names which ones the feature fixed, and the task ticks those in the vault note: `- [x]` moved under `## Done` with `· done {today}`. It also sets `status: done` on the feature's spec, planning, implementation and review notes. With no matching items, it writes "backlog: none linked or tagged". In an autopilot-all run (`AUTOPILOT_ALL_RUN` set), the user isn't there to name them: the task ticks only the items whose matching criterion passed in full, lists the rest beside the criteria, descopes none, and leaves all four notes `in-progress`. Its last step, after every check above has re-run and the evidence is quoted, is `verify-isotes/scripts/cleanup.sh --dry-run` then `cleanup.sh`, with the counts in the log, then deleting the feature's `.sim/` files as that skill's Cleanup says; no earlier phase runs it, so fixture trips and files live until here. The review session has already updated the `Flow_{area}` note.

</phase-rules>

Each phase declares:

- **Demo**: the check that ends it.
- **Covers**: the user stories it delivers (`US3, US4`) and their acceptance criteria.
- **Blocked by**: the phases that genuinely gate it, or "none".
- **Seams**: the Jest seams it tests, taken from the spec's testing decisions, or "none (Live only)".

## 3. Quiz the user

Present the phase list only, no tasks yet: number, title, Demo, Covers, Blocked by. Ask, as one grilling round with a recommended answer for each:

1. Granularity: is any phase too coarse or too fine? Merge or split?
2. Blocked by: does each phase depend only on phases that genuinely gate it?
3. Coverage: does every user story land in exactly one phase?

Iterate until the user approves the phase list. Then ask: "Companion, or should I write the tasks myself?"

Before step 4, run one more grilling round for a headless run (`/autopilot-all`). It asks each question a run would otherwise ask: open UI choices, tie-breaks a Verify line can't settle, and which saved flows to update. Write each answer, with the recommended option marked, into the planning note's `## Autopilot decisions` table. A run follows these answers and never stops to ask.

- **Write them yourself:** go to step 4.
- **Companion:** follow [`companion.md`](companion.md), then go to step 4, which adds the tags, **Verify** lines and criterion numbers to what the rounds produced.

## 4. Break each phase into tasks

Inside each approved phase, write the tasks by the `feature-workflow` skill's Step 2 task rules: smallest, non-breaking, revertible, tagged `[TDD]` or `[Live]`, with a **Verify** line and `Blocked by` where needed. Tasks may be one file each; the phase carries the vertical slice. A `[TDD]` task names its seam from the phase's **Seams**. A `src/db` function that uses the app's `db` isn't a Jest seam, because Jest can't open expo-sqlite (the Node tests in `src/db/__tests__/` use better-sqlite3); it's checked Live.

Tag a task `[Live, checked in T{n}]` only when it draws something and changes no behaviour: no tap handler, no state change, no navigation. A task that adds an interaction, such as a popover that opens and closes, keeps its own short Verify and runs it on the simulator at that task. T{n}'s **Verify** then gets one `T{m}: …` line per task it checks, naming what of T{m} it shows; `verify-isotes/scripts/deferred.sh {slug}` reports any moved check whose line is missing.

A task that renames, removes or replaces a labelled element, or puts a new screen in a flow's path, names the flows that select it (`grep -ln '<label>' .claude/skills/verify-isotes/flows/*.yaml`). Its **Verify** line runs them, and the task updates them by the upkeep rule in `verify-isotes/features/README.md`.

An `accessible` row or card exposes one joined label, so wrapping texts in one replaces their labels. Its flows and **Verify** lines match the whole label by regex (`".*, You paid, \\$7\\.25"`), and a size inside it is measured from a screenshot.

Each **Verify** that checks new behaviour names its **red state**: the state where the check must fail (the old code, the guard off, the field empty, the row absent). The task runs the check there once before trusting its pass, as `tdd` does for a test. A check that passes on red proves nothing (`assertVisible: "Olive"` matched a swatch label always on screen), so the check reads something only the change can produce (a db row, a trait). Name everything the red state needs by how to set it: the fixture by the trip's flow and the person's role, and simulator state no flow sets (the hardware keyboard, the pasteboard), checked by a baseline task before the first shot. Run each Verify command that reads what exists today (a `grep`, `db.sh`, a script) once while planning, and write what it prints on the Verify line: planned checks named people the simulator didn't have, expected one `grep` hit and got two, and called a script that couldn't read the label. When the red state needs a mechanism to fire (a retry, a mutation, a time zone), confirm while planning that it fires on the fixture value the line names: a drag-cancel check named the top card, where no retry is ever scheduled, and a `Math.max` mutation can't fail on zero-sum input. A race guard's red state is the widened race: a temporary delay, two parallel taps, guard off. A task that keeps behaviour unchanged has no red state; its Verify is the regression check.

A value the plan can only learn by running (a Maestro step time, a delay knob, a timer count under fake timers, whether a write fires a live-query event) is an **unknown**, not a number to guess. Put a probe task first in the phase that needs it: it measures the value and logs it, and later tasks use the measured number. Delay knobs guessed at 3000 ended at 9000 and 20000 across two tasks.

A temporary seam (a delay knob, a debug log) that a later Demo or acceptance check needs stays in the code until the acceptance task. That task saves it as the check's patch (`git diff` into `<name>.patch`, with a `# Needs:` header, `verify-isotes` features README) and then removes it, so `ctr.sh --with-temp` can re-run the check later. A plan that removed a delay knob in a middle phase made two later checks re-add it by hand and restore the hook from a copy.

A criterion about a trait or container `idb` doesn't expose (a header trait, a group label) says `verified by: real-device pass` from the start.

A UI task's board check compares bounds with the board's HTML, as the vault's `Ref_claude-design.md` → "In the feature workflow" describes. Its **Verify** line says so; a rendered picture of the board is used only when the user asks for one. When the board can't be opened, the check compares against the Look line values (step 1) plus a pixel measurement from a screenshot.

Tasks describe code in pseudo code (`phase-formats.md`), not as finished code. When a task uses an existing prop, hook, package API or theme token for the first time in the feature, add a **Relies on** line naming it, with the `file:line` or versioned docs URL that confirms it (the package version comes from `pnpm plan:check`). Open the file or page to write the line: the reviews of three features traced a wrong class, role or API to an installed file nobody opened. Anything the docs leave open goes in the note's Unknowns table with a Check task and a fallback.

Done when every acceptance criterion in the spec traces to a task — write that task's number into the criterion's `verified by` (`Live (T12)`) — and every phase's last task ends on its Demo. Then read each criterion and each Demo Verify line for behaviours (a tap that changes state, a close, a save) and check that each one appears in the body of the task that builds it, not only in the task that checks it. Split a criterion with several clauses or cases ("add, edit or delete", "today as the biggest day") and give each one a fixture where it holds and a Verify line that reads it: reviews of six features found a traced criterion checked only on its first clause.

## 5. Write the planning note

Write `Feat_{slug}_planning.md` from `templates/Feat_planning_template.md`, and copy the spec's `screen/` and `area/` tags into its frontmatter `tags`. The template holds the note's layout (sections, phase header lines, the Acceptance phase); a change to that layout here updates the template too. Under the Goal, declare `Schema change: yes` or `Schema change: no`, and `Branch: main` or `Branch: feature/<slug> (worktree)`. `/worktree-start` reads the schema line, because only one schema-changing worktree runs at a time, and a headless run reads the Branch line to pick where it commits. Each phase is a section under **Task List**:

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

Then run `pnpm plan:check /Users/admin/repository/vault/isotes/Feat_{slug}_planning.md` from the repo root. It reports class names Tailwind can't build with this config, rem-based sizes (NativeWind's rem is 14 px), `@/` imports that are missing or don't export a name, and each package's installed version. When the user intends `/autopilot-all`, run it again with `--autopilot` (`pnpm plan:check --autopilot <note>`). It also fails a task whose Verify needs computer use, Device Hub, a real iPhone, VoiceOver or Plannotator, and a task whose code imports an uninstalled package. Fix the plan until it prints `plan:check ok`, then hand back to the `feature-workflow` skill's Step 2 review gate.
