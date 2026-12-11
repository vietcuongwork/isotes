# Expense photos

A user opens a saved expense and adds a photo to it from the camera or the photo library. The photo shows as a card on the detail screen and stays after a relaunch.

## Sub-features

- `ep-empty` the dashed "Add a photo" block on an expense with no photos.
- `ep-add-library` the action sheet's "Choose from library" saves the picked photo as a card.

## How to get to it (user POV)

- A trip's Expenses tab: tap an expense row. The photos block sits under the position line.

## Driving it with Maestro

Preconditions:

- `scripts/doctor.sh` → `doctor: ok`.
- The fixture photos are in the simulator's library (`.sim/photos/make.sh`), and `ios.simslim` is off for the workspace.

- **Run it.** Run SKILL.md's "Whole flow" command with `expense-photos` (`flows/expense-photos.yaml`).
- **Trip.** Creates `Flow expense-photos <MM-DD HH:mm>` in JPY and adds "Receipt test" ¥24,800, paid by You, split equally with Ana and Ben.
- **Empty block.** Open the expense. Result: `Add a photo`.
- **Action sheet.** Tap `Add a photo`. Result: `Take photo`, `Choose from library`, `Cancel`. Cancel adds nothing.
- **Pick.** `Choose from library`, then the grid cell at `50%,44%` (`receipt-1.jpg`, a red card). Result: `Photo 1 of 1, opens it`, and `Add a photo` is gone.
- **Relaunch.** A cold start lands on Welcome: `I've used it before`, the flow's trip, the expense. Result: `Photo 1 of 1, opens it`.
- **Proof: stored rows.** `scripts/db.sh "SELECT position, file_name FROM expense_photos"` → `0|<uuid>.jpg`, and `.sim/photos/ls.sh` lists the same name.

## Gotchas

- The picker grid shows the newest photo last; a tap by position depends on the fixtures having been added in `make.sh`'s order.
- Photos on a Stim simulator needs slim mode off ([[Debug_stim-slim-sim-photos]]).
- Each run leaves its photo file in the app's `photos` folder until the launch sweep (Phase 4) exists.
