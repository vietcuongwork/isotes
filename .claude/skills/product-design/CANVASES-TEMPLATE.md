# Canvases: <App name>

The claude.ai Design canvases, which source wins when they disagree, picked designs waiting for code, and deliberate divergences. Tokens and style rules are in `DESIGN.md`.

## Canvases

Every design lives on a claude.ai Design canvas in the "<folder name>" folder. The title gives its status:
- **Final:** shows only what `main` ships. Code is built from it.
- **Draft:** options for a feature or an idea. Once picked, it's titled `(picked)` and waits under "Waiting for code" until its code merges.

A screen goes on its flow's canvas. A component, a rule every screen follows, or motion several flows share goes on `Final · 00 Design system`. A screen with no board takes its look from `DESIGN.md` alone: ask before inventing a layout.

| Canvas | Boards | Code |
|---|---|---|
| [Final · 00 Design system](<url>) | Foundations: <boards>. Components: <boards>. States: <boards>. Motion: <boards> | the rules every screen follows |
| [Final · 01 <flow>](<url>) | <boards> | <code folders> |

## Which source wins

1. **Divergences** (below). A row overrides every other source inside its scope.
2. **`DESIGN.md`**, for the look: color, type, spacing, radius, elevation and component shapes. Code takes values through the theme files, never as hex.
3. **The screen's board on its Final canvas**, for layout and states. When a board disagrees with `DESIGN.md`, `DESIGN.md` wins. If the board is right, update `DESIGN.md` first, then the board.
4. **Draft canvases never**, except a picked board when its feature is reviewed. Otherwise ask.

When two sources at the same level disagree, ask, and record the answer here.

Boards hold inline hex only. Read a token's name from `DESIGN.md`, never by matching a board's hex.

## Waiting for code

Picked designs whose code hasn't merged to `main` yet. Port moves each one to its Final canvas after the merge.

| Draft | Picked boards | Replaces | Feature | Picked |
|---|---|---|---|---|

## Divergences

Places where the app is deliberately different from a Final board. Before building a screen, read the rows that cover its boards. If the code differs from a board and no row covers it, ask, then add a row or fix the code. The row is the only record, since `src` holds no comments. If a board has changed since a row's date, check the row with the user before relying on it.

| Board says | The app does | Why | Scope | Date |
|---|---|---|---|---|
