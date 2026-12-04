# Edit history

Every save from Edit expense that changes something keeps a copy of the expense as it was before. No screen shows the history yet, so the proof is in the database.

## Sub-features

- `eh-record` each changing save adds one stored revision holding the expense and split from before it.

## How to get to it (user POV)

- A trip's Expenses tab: tap an expense row, then "Edit expense", change something, "Save changes".

## Driving it with Maestro

Preconditions:

- `scripts/doctor.sh` → `doctor: ok`.
- No MCP steps planned for the rest of this session.

- **Run it.** Run SKILL.md's "Whole flow" command with `edit-history` (`flows/edit-history.yaml`).
- **Trip.** Creates `Flow edit-history <MM-DD HH:mm>` in JPY, then adds "Dinner" ¥24,800, paid by You, split equally with Ana and Ben.
- **First save.** `Edit expense` → `24,800` → `Delete` five times → `30000` → `Done` → `.*3 people.*` → `B, Ben.*` → `id: sheet-close` → `Save changes`. Result: `¥30,000`.
- **Second save.** `Edit expense` → long press `Dinner` → `Select All` → type `Dinner in Pontocho` → Return → `Save changes`. Result: Expense detail reads `Dinner in Pontocho`.
- **Proof: stored revisions.** Run `.claude/skills/verify-isotes/scripts/db.sh "SELECT json_extract(r.snapshot, '$.amount'), json_extract(r.snapshot, '$.description'), json_array_length(r.snapshot, '$.splits') FROM expense_revisions r JOIN expenses e ON e.id = r.expense_id WHERE e.trip_id = (SELECT id FROM trips WHERE name LIKE 'Flow edit-history %' ORDER BY created_at DESC LIMIT 1) ORDER BY r.created_at, r.rowid"`. Output: `24800|Dinner|3` then `30000|Dinner|2`.

## Gotchas

- The description field is filled in the edit sheet, so its placeholder is gone: select it by its text and replace it with Select All.
