# Phase formats

Every phase keeps its header (Demo, Covers, Blocked by, Seams), and every task keeps its kind, its tag and its **Verify** line. The template shows the layout, and the newest `Feat_*_planning.md` in the vault shows a full plan.

## Writing a task

- **Title:** `T{n} · {Kind} · {what changes, in plain words} (`{name}`).` The kinds are in the template's table. A task that only proves something is a Check.
- **Why:** one sentence, only when the title doesn't make the reason obvious. Name the rule or the situation that forces it.
- **Functions and hooks:** In and Out in words, then the Signature in real code, because other files depend on it.
- **Components:** Props, then How it works as a pseudo render: what shows, each condition as an if/else, and which callback each tap calls.
- **How it works:** pseudo code, one step per line, with the edge each step handles. Real code only for a line that's hard to get right (a formula, a constant and where it comes from), a few lines at most.
- **Wiring:** pseudo code per screen: the hook it calls, what it passes to rows, what it renders.
- **Relies on:** When a task uses an existing prop, hook, package API or theme token for the first time in the feature, add a **Relies on** line naming it, with the `file:line` or versioned docs URL that confirms it (the package version comes from the plan check). Open the file or page to write the line: the reviews of three features traced a wrong class, role or API to an installed file nobody opened. Anything the docs leave open goes in the note's Unknowns table with a Check task and a fallback.
- **Verify:** the result to look for and the red state. Name the flow or script; spell out a command only when it's new. The rules are under "The Verify line" below.
- No list a tool can produce. Write the command instead ("run the type check and fix every member literal it reports").
- Steps that always come in the same order share a short heading (The database layer: DB column, Type + transform, DB function).

## Tags and order

- Tag each task after its title: `[TDD]` for logic callable as a plain function (see the `tdd` skill's scope), `[Live]` for running the real thing (the app, or a tool's real command), `[Live, checked in T{n}]` for a piece a later task renders (no Verify line of its own).
- A task that keeps behaviour unchanged runs its own tests and the type check; its flows and screenshots wait for the phase Demo.
- Prefactoring tasks come first. A task that depends on a non-adjacent task says `Blocked by: T{n}`. Tasks cover the full scope.
- A `[TDD]` task names its seam from the phase's **Seams**. The verify skill's `PLANNING.md` names the code in this app that can't be one.

Tag a task `[Live, checked in T{n}]` only when it draws something and changes no behaviour: no tap handler, no state change, no navigation. A task that adds an interaction, such as a popover that opens and closes, keeps its own short Verify and runs it in the app at that task. T{n}'s **Verify** then gets one `T{m}: …` line per task it checks, naming what of T{m} it shows; `implementing-tasks/scripts/deferred.sh {slug}` reports any moved check whose line is missing.

## The Verify line

Each **Verify** that checks new behaviour names its **red state**: the state where the check must fail (the old code, the guard off, the field empty, the row absent). The task runs the check there once before trusting its pass, as `tdd` does for a test. A check that passes on red proves nothing (one matched a label that is always on screen), so the check reads something only the change can produce (a stored row, a control's state). Name everything the red state needs by how to set it: the fixture by the flow that makes it, and any state no flow sets, checked by a baseline task before the first shot. Run each Verify command that reads what exists today (a `grep`, a query, a script) once while planning, and write what it prints on the Verify line: planned checks named people the test data didn't have, expected one `grep` hit and got two, and called a script that couldn't read the label. When the red state needs a mechanism to fire (a retry, a mutation, a time zone), confirm while planning that it fires on the fixture value the line names: a drag-cancel check named the top card, where no retry is ever scheduled, and a `Math.max` mutation can't fail on zero-sum input. A race guard's red state is the widened race: a temporary delay, two parallel taps, guard off. A task that keeps behaviour unchanged has no red state; its Verify is the regression check.

A value the plan can only learn by running (a flow step's time, a delay knob, a timer count under fake timers, whether a write fires an event) is an **unknown**, not a number to guess. Put a probe task first in the phase that needs it: it measures the value and logs it, and later tasks use the measured number. Delay knobs guessed at 3000 ended at 9000 and 20000 across two tasks.

A temporary seam (a delay knob, a debug log) that a later Demo or acceptance check needs stays in the code until the acceptance task. That task saves it as the check's patch (`git diff` into `<name>.patch`, with a `# Needs:` header, the verify skill's features README) and then removes it, so the check can be re-run later. A plan that removed a delay knob in a middle phase made two later checks re-add it by hand and restore the hook from a copy.

A task that renames, removes or replaces a labelled element, or puts a new screen in a flow's path, names the flows that select it (`grep -rln '<label>'` in the verify skill's `flows/`). Its **Verify** line runs them, and the task updates them by the upkeep rule in that skill's `features/README.md`.

A UI task's board check compares bounds with the board's `.dc.html` source, read from its canvas (`CANVASES.md` links each one). Its **Verify** line says so; a rendered picture of the board is used only when the user asks for one. When the board can't be opened, the check compares against the Look line values (step 1) plus a pixel measurement from a screenshot.

## UI phase

The phase mostly changes how a screen looks. Add, under the phase header:

1. **Layout:** a box diagram with one box per component, labelled only with what changes the layout flow or is hard-coded: flex direction, alignment, absolute position, fixed width or height.

   ```text
   ┌───────────────────────────────┐
   │ Header: flex-row              │
   │ ┌──────────────┐ ┌──────────┐ │
   │ │ Title: flex-1│ │ X: 44×44 │ │
   │ └──────────────┘ └──────────┘ │
   └───────────────────────────────┘
   ```

2. **Fixed sizes and missing tokens:** a table of element, value and why it has no token.

Each component task gets a **Look** line: the sizes and gaps its board sets, and the board's name. The phase's last task searches the phase's diff for sizes written as raw numbers instead of tokens and reports each hit as planned or new. A new one is the user's call: keep it, or add a token.

## Code phase

Where a step depends on an earlier result, write the Check task and a branch for each outcome.

## Other phases

Readiness and acceptance phases keep plain tasks.
