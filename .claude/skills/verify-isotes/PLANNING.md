# Planning for isotes

What a spec or a plan has to know about testing this app. Read by `to-phases`, `tdd` and the spec template.

## Test seams

- **Good seams:** split and remainder math (`splitHelpers.ts`), transforms, and pure logic extracted from UI (e.g. `sheetMath`, `keyboardInset` in `src/components/sheet-keyboard/__tests__/`).
- **Not a Jest seam:** a `src/db` function that uses the app's `db`, because Jest can't open expo-sqlite (the Node tests in `src/db/__tests__/` use better-sqlite3). It's checked Live.
- **Checked Live:** focus and blur, keyboard timing and NativeWind styling. Jest can pass while the device fails (see `.claude/rules/isotes-code-style.md`, Pressable function styles).
- Tests live in a `__tests__/` folder next to the code.

## Edge cases to ask in a spec

- Which rows does the number pad cover, and how does the user reach them?
- What happens to a pending Undo when the user leaves the screen? Today every Undo toast is dropped when its screen unmounts.

## Verify lines

- **Red state.** Name the fixture by the trip's flow and the person's role. No flow sets the hardware keyboard or the pasteboard, so a baseline task checks them before the first shot. Read a db row (`scripts/db.sh`) or a trait: `assertVisible: "Olive"` once matched a swatch label that is always on screen.
- **Joined labels.** An `accessible` row or card exposes one joined label, so wrapping texts in one replaces their labels. Its flows and **Verify** lines match the whole label by regex (`".*, You paid, \\$7\\.25"`), and a size inside it is measured from a screenshot.
- **Not visible to `idb`.** A criterion about a trait or container `idb` doesn't expose (a header trait, a group label) says `verified by: real-device pass` from the start.
- **Temporary seams.** `scripts/rerun-checks.sh --with-temp` applies a check's saved patch and re-runs it.
