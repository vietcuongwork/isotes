# Phase formats

Every phase keeps its header (Demo, Covers, Blocked by, Seams), and every task keeps its kind, its tag and its **Verify** line. The template shows the layout, and the vault's `Ref_planning-example` a full plan in it.

## Writing a task

- **Title:** `T{n} · {Kind} · {what changes, in plain words} (`{name}`).` The kinds are in the template's table. A task that only proves something is a Check.
- **Why:** one sentence, only when the title doesn't make the reason obvious. Name the rule or the situation that forces it.
- **Functions and hooks:** In and Out in words, then the Signature in real TypeScript, because other files depend on it.
- **Components:** Props, then How it works as a pseudo render: what shows, each condition as an if/else, and which callback each tap calls.
- **How it works:** pseudo code, one step per line, with the edge each step handles. Real code only for a line that's hard to get right (a formula, a constant and where it comes from), a few lines at most.
- **Wiring:** pseudo code per screen: the hook it calls, what it passes to rows, what it renders.
- **Relies on:** see SKILL.md step 4.
- **Verify:** the result to look for and the red state. Name the flow or script; spell out a command only when it's new.
- No list a tool can produce. Write the command instead ("run `npx tsc --noEmit` and fix every member literal it reports").
- Steps that always come in the same order share a short heading (The database layer: DB column, Type + transform, DB function).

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

Each component task gets a **Look** line: the sizes and gaps its board sets, and the board's name. The phase's last task searches the phase's diff for `no token` and reports each hit as planned or new. A new one is the user's call: keep it, or add a token.

## Code phase

Where a step depends on an earlier result, write the Check task and a branch for each outcome.

## Other phases

Readiness and acceptance phases keep plain tasks.
