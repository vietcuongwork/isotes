# Edit expense

A user opens a saved expense and taps "Edit expense": the Add expense sheet opens filled from it, and "Save changes" updates the expense, which the detail screen and the Expenses tab then show.

## Sub-features

- `ee-open` the sheet is titled "Edit expense" and holds the saved amount, description, activity, date, payer and split.
- `ee-save` "Save changes" updates the same expense and replaces its split rows.
- `ee-delete` the round button beside the pill still opens the delete dialog.

## How to get to it (user POV)

- A trip's Expenses tab: tap an expense row, then "Edit expense" in the detail screen's footer.

## Driving it with Maestro

Preconditions:

- `scripts/doctor.sh` → `doctor: ok`.
- No MCP steps planned for the rest of this session.

- **Run it.** Run SKILL.md's "Whole flow" command with `edit-expense` (`flows/edit-expense.yaml`).
- **Trip.** Creates `Flow edit-expense <MM-DD HH:mm>` in JPY, then adds "Dinner" ¥24,800, paid by You, split equally with Ana and Ben.
- **Open.** The row `Dinner, You paid, ¥24,800.*` → `Edit expense`. Result: `Save changes`, `24,800` and `Dinner`.
- **Change and save.** Tap `24,800` → wait for `id: number-pad` → `Delete` five times → type `26400` → `Done` → `Save changes`. Result: the sheet closes and the screen reads `¥26,400`.
- **Trip home.** `Back`. Result: `Dinner, You paid, ¥26,400.*`.
- **Proof: stored rows.** Run `.claude/skills/verify-isotes/scripts/db.sh "SELECT e.amount, m.name, s.individual_amount FROM expenses e JOIN expense_splits s ON s.expense_id = e.id JOIN members m ON m.id = s.member_id WHERE e.trip_id = (SELECT id FROM trips WHERE name LIKE 'Flow edit-expense %' ORDER BY created_at DESC LIMIT 1) ORDER BY m.name"`. Output: three rows of `26400.0|<name>|8800.0`.

## Gotchas

- The pad's delete key is `Delete`; the footer's round button is `Delete expense`.
- To compare ids and `created_at` across a save, query before and after: the flow itself runs straight through.
- The delete dialog is dismissed with "Keep it"; the flow doesn't open it.
