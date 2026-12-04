# Edit history

Every save from Edit expense that changes something keeps a copy of the expense as it was before. Expense detail then reads "Edited once", "Edited twice" or "Edited N times", and tapping it opens the Edit history sheet: one closed row per save, newest first, then a Created row.

## Sub-features

- `eh-record` each changing save adds one stored revision holding the expense and split from before it.
- `eh-link` an edited expense shows the count on its meta line; an unedited one shows nothing.
- `eh-open` tapping a save shows its changed fields as before → after; one save is open at a time.
- `eh-shares` an open save that moved money shows each person's share before and after and your position line; its closed row shows your delta.
- `eh-list` the sheet lists the saves and the Created row, and closes with Done, a swipe down or a scrim tap.

## How to get to it (user POV)

- A trip's Expenses tab: tap an expense row, then "Edit expense", change something, "Save changes".
- On that expense's detail: tap "Edited once" / "Edited twice" / "Edited N times".

## Driving it with Maestro

Preconditions:

- `scripts/doctor.sh` → `doctor: ok`.
- No MCP steps planned for the rest of this session.

- **Run it.** Run SKILL.md's "Whole flow" command with `edit-history` (`flows/edit-history.yaml`).
- **Trip.** Creates `Flow edit-history <MM-DD HH:mm>` in JPY, then adds "Dinner" ¥24,800, paid by You, split equally with Ana and Ben.
- **First save.** `Edit expense` → `24,800` → `Delete` five times → `30000` → `Done` → `.*3 people.*` → `B, Ben.*` → `id: sheet-close` → `Save changes`. Result: `¥30,000`.
- **Second save.** `Edit expense` → long press `Dinner` → `Select All` → type `Dinner in Pontocho` → Return → `Save changes`. Result: Expense detail reads `Dinner in Pontocho`.
- **History sheet.** `Edited twice, edit history` → the sheet reads `Dinner in Pontocho · edited twice`, then buttons `Description changed, <time>, total ¥30,000` and `Amount and people changed, <time>, total ¥30,000, +¥15,000 you're owed`, then `Created, <time>, ¥24,800` (no button trait: `traits.sh "changed, |^Created, "`). The flow then opens both saves.
- **Open a save.** `Amount and people changed, .*` → `¥24,800`, `¥30,000`, `3 → 2 · Ben left`; scrolling down, the share table (`Ben, Left, ¥8,266 → —, not in split, −¥8,266`) and `You're now owed ¥15,000`. Then `Description changed, .*` → `Dinner`, `Dinner in Pontocho`, and the first closes. The open row's value reads `expanded` in `idb ui describe-all`. The flow ends with the sheet open.
- **Other rows.** Activity, date, payer and split method rows on a second expense are saved in `.sim/ctr/edit-history/c10-fields.yaml`.
- **Closing.** `id: sheet-close`, a swipe down from `Edit history`, or `Close sheet` (the scrim; only while the sheet is short): saved in `.sim/ctr/edit-history/c15-close.yaml`.
- **Proof: stored revisions.** Run `.claude/skills/verify-isotes/scripts/db.sh "SELECT json_extract(r.snapshot, '$.amount'), json_extract(r.snapshot, '$.description'), json_array_length(r.snapshot, '$.splits') FROM expense_revisions r JOIN expenses e ON e.id = r.expense_id WHERE e.trip_id = (SELECT id FROM trips WHERE name LIKE 'Flow edit-history %' ORDER BY created_at DESC LIMIT 1) ORDER BY r.created_at, r.rowid"`. Output: `24800|Dinner|3` then `30000|Dinner|2`.

## Gotchas

- The detail pager keeps the neighbor page mounted, so a tree read can list another expense's `Edited …` link. Check the frame's `y`, or a screenshot.
- The description field is filled in the edit sheet, so its placeholder is gone: select it by its text and replace it with Select All.
