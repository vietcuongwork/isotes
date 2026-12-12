# Expense photos

A user opens a saved expense and adds a photo to it from the camera or the photo library. The photo shows as a card on the detail screen and stays after a relaunch.

## Sub-features

- `ep-empty` the dashed "Add a photo" block on an expense with no photos.
- `ep-add-library` the action sheet's "Choose from library" saves the picked photo as a card.
- `ep-delete` deleting the expense removes its photo rows and files (`expense-photos-delete.yaml`, run after `expense-photos.yaml`).
- `ep-camera` Take photo with camera access denied shows "Camera is off for isotes" (`expense-photos-camera.yaml`).
- `ep-fan` the header "PHOTOS · n OF 3", the "+ Add" chip and up to three cards fanned.
- `ep-preview` a card opens the full-screen preview at that photo; swipe, Remove with its confirm, and removing the last photo brings back "Add a photo" (`expense-photos.yaml`).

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
- **Pick.** `Choose from library`, the grid cell at `50%,44%` (`receipt-1.jpg`), then Done at `90%,16%` (the picker is multi-select). Result: `Photo 1 of 1, opens it`.
- **Add two more.** The chip (`Add a photo`), the library, `16%,44%` (`receipt-2.jpg`), `84%,29%` (`receipt-3.jpg`), Done. Result: `Photo 3 of 3, opens it`, header `photos · 3 of 3`, no `Add a photo`.
- **Relaunch.** A cold start lands on Welcome: `I've used it before`, the flow's trip, the expense. Result: `Photo 1 of 3, opens it`.
- **Proof: stored rows.** `scripts/db.sh "SELECT position, file_name FROM expense_photos"` → positions 0, 1, 2 with `<uuid>.jpg` names, and `.sim/photos/ls.sh` lists the same name.

## Gotchas

- A card's label hides its child text, so "Photo missing" is read from a screenshot, not asserted.
- With one free slot the picker is single-select: no header, no Done.
- The picker grid shows the newest photo last; a tap by position depends on the fixtures having been added in `make.sh`'s order.
- Photos on a Stim simulator needs slim mode off ([[Debug_stim-slim-sim-photos]]).
- A file no row names goes at the next launch (`[photos] swept n` in the Metro log).
- Maestro's `launchApp` allows every permission, so the camera flow denies it with `permissions: camera: deny`. `simctl privacy revoke` is undone by that launch.
