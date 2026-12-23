---
name: product-design
description: Product and design sources kept in step with the code: PRD.md, DESIGN.md, CANVASES.md and the claude.ai canvases. Use to set up a project's PRD and design, for a grilling question about UI (a screen, an edge case, a transition, an interaction), when the user wants to try a design idea, to port a picked design after its merge, and to check code against its board at review.
---

# Product design

Product and design live in four places, and this skill keeps them in step:

- `PRD.md` says what the app does: its users, flows and screens.
- `DESIGN.md` holds the tokens and the style rules. Agents read it before drawing a board or styling a screen.
- `CANVASES.md` indexes the canvases and tracks picked designs waiting for code, and places where the code diverges from a board.
- Canvases on claude.ai, made from the Design type. A **Final** canvas shows only what `main` ships. A **Draft** canvas holds options that aren't on `main` yet.

`CANVASES.md` "Which source wins" settles a disagreement between them. A project with no `DESIGN.md` starts at Setup.

## Setup

1. **PRD.** Read `PRD.md`. With none, interview the user and write it with these sections: Problem, Users, Goal and definition of done, Principles, Non-goals, Scope and status, Screens, Flows, Later, Open decisions, Where things live. Done when every flow names its screens in order.
2. **References.** Ask for the apps, screenshots or brand the user wants to borrow from, and read the code's theme files if it has any. Every token value comes from one of these or from the user's yes.
3. **DESIGN.md and CANVASES.md.** Copy [DESIGN-TEMPLATE.md](DESIGN-TEMPLATE.md) and [CANVASES-TEMPLATE.md](CANVASES-TEMPLATE.md) to the repo root as `DESIGN.md` and `CANVASES.md`, and fill `DESIGN.md` in with the user, one section per round. Done when every token has a value and a usage line, and every rule section is filled or says "none yet".
4. **Canvases.** Create `Final · 00 Design system` with the pages Foundations, Components, States and Motion, then one `Final · NN <flow>` per PRD flow, numbered in PRD order. Add a row for each to `CANVASES.md` "Canvases". Claude can't put an artifact in a folder, so ask the user to drag each one into the design folder.

## Keeping the PRD current

This skill owns the PRD's structure and its design pointers:

- A feature that changes scope edits its own rows in "Scope and status" and "Screens", in a planning task.
- Port updates the Design line of each screen it touches.
- "Where things live" names only files and canvases that exist.

## Try options

For a grilling question about UI, or an idea the user wants to try.

1. **Draft canvas.** Use `Draft · <feature>`, or create it. Give each option one board, titled `Q<n> <letter>: <option>` for a grilling question and `<letter>: <option>` for an idea. Skip the boards when the options differ only in wording.
2. **Build from the sources.** Read `DESIGN.md` before the first board, and take every value from its tokens. A motion design starts from its "Motion and feedback" table and the Motion page of `Final · 00 Design system`. Chrome shared with built screens (header, back button, tab bar, sheet header) is copied from its Final board or its component in the code. List any value with no token in the reply, so the code can flag it.
3. **Show.** Link each board as `<url>#artboard-<path>`, and as `<url>#play-<path>` when it's interactive. A grilling question puts the links in its "See it" line, and waits for its boards like any unsettled prerequisite.
4. **Pick.** When the user picks, retitle the chosen board `<title> (picked)` and the others `<title> (not chosen)`, retitle the canvas `Draft · <feature> (picked)`, and add a row to `CANVASES.md` "Waiting for code". Done when the row names each picked board and the Final board it replaces.

Principles: exhaust-the-design-space (each option is a different approach to the interaction, not a restyle of one layout; options that differ only in wording get no boards).

## Code against its board

At a feature's review, when the feature has a "Waiting for code" row, the Spec reviewer reads each picked board's source and compares it with the diff: the order of elements, the copy, and the token names. It takes no screenshots, because the user's look at acceptance covers visual faults. For each mismatch:

- The code is wrong: fix the code.
- The code is right for a reason the board doesn't show: add a row to `CANVASES.md` "Divergences".
- The board is out of date: change it through Try options before Port.

## Port

Run after the code behind a "Waiting for code" row merges to `main`, from `/worktree-finish` or the end of acceptance, and only then: a Final board ahead of the code would send the next build to a screen the app lacks.

1. **Home.** A board one flow uses goes on that flow's canvas. A board several flows use goes on `Final · 00 Design system`: a component, with its states and its own motion, on Components; a rule every screen follows (loading, empty, error, save feedback) on States; motion shared across flows on Motion.
2. **Replace.** The picked board takes the place of the board for the same screen. Copy it with `copy_file`, copy its uploads with `copy_asset` and point it at the new ids, and repoint its links to boards on the new canvas.
3. **Write it down.** Update the canvas's row in `CANVASES.md` "Canvases", each token or rule in `DESIGN.md` the pick changed, and the screen's Design line in `PRD.md`. Delete the "Waiting for code" row.
4. **Close the draft.** Ask, then delete the Draft canvas. Done when no "Waiting for code" row names it.

## New tokens

A design that needs a new token proposes it first: the `DESIGN.md` line and the matching theme file line, each with its own yes. Boards use it only after both land.

## Canvas gotchas

- Rename a Design canvas through the `"title"` key in `project/canvas.json`.
- A board imports only boards on its own canvas, and an upload belongs to one canvas. To reuse either on another canvas, copy it.
- Removing a board removes its file and its `boards` and `order` entries in the same call.
