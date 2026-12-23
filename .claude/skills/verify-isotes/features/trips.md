# Trips

A returning user opens the light Trips list from Welcome: every trip as a card, the most recently viewed first, under "Your trips", a search field with a filter icon beside it, and a count row ("N trips · Recently viewed" with the filter chip). Search matches part of a trip's name, ignoring case, accents and Đ/đ; a query that matches nothing shows "No trips match “…”" with a hint, and a user with no trips sees the sleeping raven and "No trips yet" with no search.

## Sub-features

- `tr-filter` opens the menu from the filter icon; a pick filters or sorts and closes it, a tap outside closes it with no change.
- `tr-chip` shows the picked filter as a tinted chip whose ✕ clears it; with no filter it reads "All trips".
- `tr-open` opens Trips from Welcome's "I've used it before".
- `tr-search` lists only the trips whose names contain the query, and the count follows.
- `tr-no-matches` shows "No trips match “{query}”" and its hint, hides the count row, and keeps New trip.
- `tr-clear` empties the query with the field's clear button and lists every trip again.
- `tr-no-trips` shows the sleeping raven, "No trips yet", its body line and New trip, with no search and no header raven.
- `tr-loading` shows the header with the peeking raven, the search field, the count row with a bar for its count and four placeholder cards while the first read is pending; search takes typing meanwhile.

## How to get to it (user POV)

- Welcome after a cold launch: "I've used it before".
- Back from a trip opened from a card: the swipe back returns to Trips with the query kept.

## Driving it with Maestro

Preconditions:

- `scripts/doctor.sh` → `doctor: ok`.
- At least one trip exists (`scripts/db.sh "SELECT count(*) FROM trips"` above 0); with none, Trips shows the no-trips state and has no search.
- No MCP steps planned for the rest of this session.

- **Run it.** Run SKILL.md's "Whole flow" command with `trips` (`flows/trips.yaml`). Exit code `0`; the last line is `Assert that "No trips match.*" is not visible... COMPLETED`. It writes nothing.
- **Open.** `I've used it before`. Result: `Your trips` and `\d+ trips? · Recently viewed`.
- **No matches.** `Search trips` → type a query no name contains. Result: `No trips match “<query>”`, `Search looks at trip names.*` and `New trip`, with no count row.
- **Clear.** `Clear text` while the field has focus. Result: the count row again and no `No trips match.*`.
- **Filter and sort.** `Filter and sort trips` → `id: trip-filter-menu` shows; `You owe, <n> trip(s)` or `Oldest` applies and closes it. Result: only the matching cards, and `Remove filter: You owe` as the chip.
- **Proof: one match.** Seed a trip by hand named `Flow <purpose> <MM-DD HH:mm>` with an accented name (for example `Flow Đà Lạt …` through Create trip), type an unaccented part of it (`da lat`), and assert its card (`Flow Đà Lạt <MM-DD HH:mm>,.*`) and `1 trip · Recently viewed`.
- **Proof: the count.** Clear the query and assert `<N> trips · Recently viewed`, where N is `scripts/db.sh "SELECT count(*) FROM trips"`.

## Gotchas

- The count line renders upper-case on screen but its label is the raw text, such as `1 trip · Recently viewed`.
- The open menu is modal to the element tree: nothing behind it can be matched, so a tap outside it is a `point:`.
- The clear button is iOS's own (`Clear text`) and shows only while the field has focus; after coming back from a trip, tap `Search trips` first.
- With the no-matches message showing there is nothing to swipe, so `hideKeyboard` fails; close the keyboard with `pressKey: Enter` (the Search key).
- Cards are one accessibility element each, labelled `<name>, created <date>, <code>, <N people>, spent <total>, <position>`: match by regex on the name.
- The no-trips state needs an empty database. Check it on the spare simulator, never by deleting trips on the working one: `T=$(.claude/skills/verify-isotes/scripts/fresh.sh)`, then `maestro test --device "$T" …`, then `fresh.sh --shutdown`.
- The first read takes about 25 ms, so the placeholders last a few frames. To hold them, add a temporary `setTimeout` around `setTrips` in `useTrips.ts` (the loading-states branch had a `DEBUG_LOADING_DELAY_MS` knob and removed it at acceptance) and remove it before the `trips` flow. Maestro needs about 1.7 s per step, and the pulse slows the steps further, so a flow that asserts "Loading trips" after typing needs 20000 ms (c05), a flow that only opens Trips 9000 ms, and a flow that records the hand-over 3000 ms. The loading-states flows (c01 to c07) were deleted with its worktree; the planning note's Demo tasks list what each one asserted.
- While loading, the element tree has one "Loading trips" element and no bone elements. The count bar is hidden from VoiceOver too.
- With 30+ trips, `scrollUntilVisible` to the oldest card needs `speed: 90` and a longer `timeout` than the 20 s default.
