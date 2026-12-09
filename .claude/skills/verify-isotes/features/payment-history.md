# Payment history

A user opens a person's row on Balance and reads their payments: the newest three as tiles with the payer's avatar, title, amount, method and date, and for a payer the running "left", "now square" or "then gets back" line. A "Square on {date}" badge shows for someone who owed money and reached zero. "See all n payments" opens that person's Person screen.

## Sub-features

- `history-detail` the open row's detail line adds " · sent ¥X" and " · got ¥Y", each only when not zero.
- `history-tiles` up to 3 tiles, newest first, each one element labelled "{title} {amount}, {method} · {date}. Edit payment". The after line is drawn but is not part of the label.
- `history-badge` "Square on {date}" for someone who owed and reached zero; "Owing again since {date}" beside it while they owe again.
- `history-empty` "No payments yet." for a person with none.
- `history-see-all` "See all n payments", only with more than 3; opens Person.

## How to get to it (user POV)

- "Balance, tab, 2 of 3", then a row under "PER PERSON". Only one row is open at a time.

## Driving it with Maestro

Preconditions:

- `scripts/doctor.sh` → `doctor: ok`.
- No MCP steps planned for the rest of this session.

- **Run it.** Run SKILL.md's "Whole flow" command with `payment-history` (`flows/payment-history.yaml`).
- **Trip.** Creates `Flow payment-history <MM-DD HH:mm>` in JPY with Mai and Tom, then "Dinner" ¥9,000 paid by You, split equally between three. Tom pays You four times from the settle-up row: ¥1,000, ¥1,000, ¥500, ¥500, all dated today. Result: Tom is square, You +¥3,000, Mai −¥3,000.
- **Tom's row.** Result: detail `Paid ¥0 · share ¥3,000 · sent ¥3,000`, badge `Square on .*`, no `Owing again.*`, tiles `Paid you ¥500, Cash · .*\. Edit payment` twice then `Paid you ¥1,000, …`, and `See all 4 payments`.
- **You's row.** Result: `Paid ¥9,000 · share ¥3,000 · got ¥3,000`, tiles `Tom paid you ¥500, …`, and no `left ¥.*` text anywhere.
- **Mai's row.** Result: `No payments yet.`
- **See all.** Tom's row → `See all 4 payments`. Result: Tom's Person screen (`Remove from trip`) scrolled to `Payments`: the badge `Square on .*`, the tiles, and `Expenses` below `Payments`.
- **Mai's Person.** Back, `Expenses, tab, 1 of 3`, `People: You and .*`, Mai's row. Result: `Payments` and `No payments yet.`
- **Proof: stored rows.** `.claude/skills/verify-isotes/scripts/db.sh "SELECT f.name, t.name, p.amount, p.method, p.date FROM payments p JOIN members f ON f.id = p.from_member_id JOIN members t ON t.id = p.to_member_id WHERE p.trip_id = (SELECT id FROM trips WHERE name LIKE 'Flow payment-history %' ORDER BY created_at DESC LIMIT 1) ORDER BY p.created_at"`. Output: four lines `Tom|You|<1000.0, 1000.0, 500.0, 500.0>|cash|<today>`.

- **Edit.** Balance, Tom's row, tap the newest `Paid you ¥500, …` tile. Result: sheet with `Tom paid you, … · square after it`, `Delete payment`, and `Save changes` with `enabled: false` until a change. Set the amount to 400, then `Save changes`: the sheet closes with no `Undo`, Tom's row reads `Tom, owes ¥100, …` and the tile `Paid you ¥400, …`.
- **Delete.** Tom's row, `See all 4 payments`, tap the ¥400 tile, `Delete payment`: `Delete this payment?`. `Keep it` returns to the sheet; `Delete` removes the tile. `db.sh` then shows three Tom rows (1000, 1000, 500).
- **Record from a row.** Back to Balance: Tom's open row (owes ¥500) shows `Record a payment from Tom`. Open Mai's row, tap `Record a payment from Mai`. Result: sheet `Mai pays you, owes ¥3,000 in total`, a `Paid to` group with chips You and Tom, amount 3,000. Tom's chip changes the pair to `Mai pays Tom, …`. 3,500 shows `That's ¥500 more than Mai owes in total.` with `Mark as paid` disabled; 3,000 shows `After this, Mai is square`. Saving shows the toast `Mai paid you ¥3,000` with `Undo`, and Mai's row reads `Mai, square, …`. `db.sh` adds `Mai|You|3000.0|cash`.

## Gotchas

- A radio chip's checked state isn't in the iOS tree, so the flow reads the selected payee from the pair line.

- The Undo toast after a save sits over the last Per person row for 5 s and swallows a tap there: wait for `notVisible: "Undo"` first.
- An open row near the bottom pushes its tiles under the tab bar. `scrollUntilVisible` stops at once for a half-hidden row, so scroll back up with an explicit `swipe` (`start: 50%, 30%`, `end: 50%, 80%`) before tapping a header above.
- A tile is one accessible element, so its after line ("now square", "left ¥500") isn't in the tree. Read it from a screenshot.
