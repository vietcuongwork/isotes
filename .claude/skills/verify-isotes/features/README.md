# isotes verification map

This directory is the maintained source for verifying isotes' user-facing behaviour on the working simulator. Read this index before driving, then use the matching feature file as the recipe. Commands and helpers are in `../SKILL.md`.

## Baseline preconditions

- `scripts/doctor.sh` prints `doctor: ok` (Metro is this checkout's and answers, nothing else open on the simulator, Maestro 2.11.0).
- The session drives with one Maestro driver: the CLI for whole flows (these recipes), or the MCP server, never both.
- Never drive while the user is using the simulator by hand; ask when unsure.

## Driving conventions

- Every recipe is a flow in `../flows/`, run with SKILL.md's "Whole flow" command; it cold-starts the app with `launchApp`.
- **Reach a trip with no taps:** links work on a cold start only, so stop the app first. Escape `( ) + . ?` in a trip name used as a text selector.

  ```yaml
  appId: com.anonymous.isotes
  ---
  - stopApp
  - openLink: isotes:///<tripId>/expense
  - extendedWaitUntil:
      visible: "<trip name>"
      timeout: 15000
  ```

- **Stable handles:** `Add expense` (the `+`), `id: number-pad`, `id: sheet-close`, `Expenses, tab, 1 of 3` (`selected: true` when open). Trip cards' labels are compound (`<name>, +₫9,666, 5 expenses · …`): match them by regex.
- **Baseline trip:** a screenshot baseline must outlive `cleanup.sh`, so its flow opens the trip the script protects (`BASELINE`, named `Flow golden-path 10-15 19:44`) or a trip named outside the `Flow …` pattern. A baseline taken on an ordinary flow trip lost that trip, and its title then differed behind every sheet.
- Select by accessibility label, `testID` (`id:`) or visible text, never `point:`. Text selectors are full-string regex.
- A task that renames, removes or replaces a labelled element, or puts a new screen in a flow's path, updates the flows and the feature file that use it in the same task. An assertion that changes because the spec changed on purpose needs the user's OK first, logged on the task's Deviation line ("Frozen targets" in CLAUDE.md).
- A flow that writes creates its own trip, `Flow <flow> <MM-DD HH:mm>`, and never edits or deletes another. `../scripts/cleanup.sh` removes flow trips at the end of a test session (SKILL.md, Cleanup).
- Treat commands as literal; keep quoted names and flags unchanged.

## Proof and skip reporting

- Capture the action and the state it leaves: the flow's own asserts, plus a read-only second view of stored values via `scripts/db.sh`.
- Pick the flow's trip as the newest by `created_at`: two runs in one minute share a name.
- Quote rows and tree values in the vault task log; run folders are scratch.
- Report an unreachable path with the command tried and the unmet precondition; never count a different path as verified.
- Save each check flow a `[Live]` task writes in `.sim/ctr/<feature-slug>/`, named by the acceptance criterion it checks (`c07-chips.yaml`), with its measuring command (`pixels.sh`, `traits.sh`, `db.sh`) as a comment at the top. A task that renames a label greps this folder as well as `flows/`.
- The folder's `setup.yaml` creates its own trip, `Flow ctr-<feature-slug> <MM-DD HH:mm>`, and adds every person the checks need, so no check reads or changes another flow's trip. A check that removes or renames someone does it to a person only that check uses. why: checks that deleted and renamed people on a shared trip needed hand restores, and `cleanup.sh` later deleted that trip with 17 checks tied to it ([[Feat_person-detail_implementation]] T24).
- Each check's header names its trip by prefix, never with a date stamp (`# Trip: Flow ctr-<feature-slug>`). A check that needs temporary code adds `# Needs: <name>.patch`, a `git diff` saved next to it in the folder.
- A check removes or renames only a person its folder's `setup.yaml` added.
- **A patch follows its file:** a `*.patch` names exact lines, so an edit to the file it targets can break it, and `rerun-checks.sh` then reports `SKIP … no longer applies` only when the check runs. After editing such a file, run `git apply --check` on each patch that targets it, in the same task, and rebuild any that fail before the live check.
- The acceptance task re-runs the folder with `../scripts/rerun-checks.sh <feature-slug> --with-temp`. It runs `setup.yaml`, then each check on the newest trip its header names. It applies a check's patch only for that check, and it writes a PASS/SKIP/FAIL summary file.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph on the user-visible behaviour, then exactly four H2s in this order: `Sub-features` (short IDs, one line each), `How to get to it (user POV)` (every user entry point), `Driving it with Maestro` (starts with `Preconditions:`, then labelled bullets pairing each user action with its flow step and observable result), `Gotchas` (traps that waste or invalidate a run). Keep implementation details out; name only user paths, stable handles, required state, commands and proof.

## Features

- [Golden path](./golden-path.md): create a VND trip, add a 90,000 expense paid by You, split equally three ways, and check the saved row and its splits.
- [Create trip](./create-trip.md): the empty-name refusal, name, description and default currency, landing on an empty Expenses tab.
- [Add expense](./add-expense.md): a decimal amount and description, an activity and a date pick, the restored draft and Start over, and saving an expense paid by You.
- [Paid by & split](./paid-by-split.md): a payer other than You, Add person from both sheets, custom amounts and shares, with the stored splits summing to each amount.
- [Edit expense](./edit-expense.md): open a saved expense, change its amount in the filled sheet, save, and check the same row and its replaced splits.
- [Edit history](./edit-history.md): edit a saved expense twice, check the two stored revisions, and open the history sheet from "Edited twice".
- [Trips](./trips.md): open Trips from Welcome, a query that matches nothing and its message, and the clear button listing every trip again; read-only.
- [Balances](./balances.md): a JPY trip with two expenses, the Balance header and settle-up rows, then an edit on Expenses read back on Balance with no relaunch.
- [Payments](./payments.md): Mark paid on a JPY trip's settle-up row, Cancel writing nothing, and Mark as paid saving one `payments` row while Balance redraws with no relaunch.
- [Payment history](./payment-history.md): a JPY trip where Tom pays four partials, then the open Balance rows' payment tiles, "Square on" badge, "No payments yet." and See all.
- [Expense photos](./expense-photos.md): add photos to an expense from the library or the camera, the fan of up to three, the preview with Remove, and the rows and files deleted with the expense.
