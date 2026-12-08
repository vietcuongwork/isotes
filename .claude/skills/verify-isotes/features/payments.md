# Payments

A user taps Mark paid on a Balance settle-up row, reads the pair and the prefilled amount in the Mark as paid sheet, and saves. The trip gets one `payments` row, and Balance redraws its settle-up card without that transfer and with no relaunch. Cancel closes the sheet and saves nothing.

## Sub-features

- `pay-button` each settle-up row has a "Mark paid: {sentence}, {amount}" button beside its "{sentence} {amount}" element.
- `pay-sheet` the Mark as paid sheet: title, the subtitle "isotes doesn’t move money. This records that it happened.", the pair tile read as "{pair}, {pairSub}" ("Tom pays you, owes you ¥9,200"), and the amount field (`id: payment-amount`) prefilled with the transfer.
- `pay-save` Mark as paid writes the row (cash, today) and closes the sheet; Balance redraws.
- `pay-cancel` the X, labelled "Cancel", closes the sheet and writes nothing.

## How to get to it (user POV)

- A trip with at least one transfer: "Balance, tab, 2 of 3", then a row's Mark paid.

## Driving it with Maestro

Preconditions:

- `scripts/doctor.sh` → `doctor: ok`.
- No MCP steps planned for the rest of this session.

- **Run it.** Run SKILL.md's "Whole flow" command with `payments` (`flows/payments.yaml`).
- **Trip.** Creates `Flow payments <MM-DD HH:mm>` in JPY, adds Mai, Linh and Tom from the People screen, then "Hotel" ¥36,800 paid by You, split equally between four.
- **Balance.** Result: `Settle up · 3 transfers`, with `Tom pays you ¥9,200`, `Mai pays you ¥9,200` and `Linh pays you ¥9,200`.
- **Cancel.** `Mark paid: Mai pays you, ¥9,200` → `Mai pays you, owes you ¥9,200` → `Cancel`. Result: the sheet closes and the card still reads `Settle up · 3 transfers`.
- **Mark as paid.** `Mark paid: Tom pays you, ¥9,200` → `Tom pays you, owes you ¥9,200` and `id: payment-amount` reading `9,200` → `Mark as paid` below the amount. Result: `Settle up · 2 transfers`, no `Tom pays you ¥9,200`, and `You get back ¥18,400`.
- **Proof: stored row.** Run `.claude/skills/verify-isotes/scripts/db.sh "SELECT f.name, t.name, p.amount, p.method, p.date FROM payments p JOIN members f ON f.id = p.from_member_id JOIN members t ON t.id = p.to_member_id WHERE p.trip_id = (SELECT id FROM trips WHERE name LIKE 'Flow payments %' ORDER BY created_at DESC LIMIT 1)"`. Output: exactly one line, `Tom|You|9200.0|cash|<today>`. One line also proves Cancel wrote nothing.

## Gotchas

- The sheet's title and its button both read "Mark as paid": tap the button with `below: { id: "payment-amount" }`.
- `assertNotVisible: "Mark paid"` passes even with the buttons on screen, because each button's element label is the whole "Mark paid: {sentence}, {amount}" string and text selectors are full-string regex.
- The sheet's close button is the X; its VoiceOver label is "Cancel".
