# Payments

A user taps Mark paid on a Balance settle-up row, reads the pair and the prefilled amount in the Mark as paid sheet, and saves. The trip gets one `payments` row, and Balance redraws its settle-up card without that transfer and with no relaunch. Cancel closes the sheet and saves nothing.

## Sub-features

- `pay-button` each settle-up row has a "Mark paid: {sentence}, {amount}" button beside its "{sentence} {amount}" element.
- `pay-sheet` the Mark as paid sheet: title, the subtitle "isotes doesn’t move money. This records that it happened.", the pair tile read as "{pair}, {pairSub}" ("Tom pays you, owes you ¥9,200"), and the amount field (`id: payment-amount`) prefilled with the transfer.
- `pay-full` the Full amount chip inside the amount field refills the transfer; the result line reads "After this, {payer} is square with {payee}" at the full amount and "After this, {payer} still owes {payee} {left}" below it.
- `pay-over` an amount above the transfer shows "That's {over} more than {payer} owes {payee}." (an alert), hides the result line and disables Mark as paid.
- `pay-how` How: Cash, Bank, Other, a radio group with Cash preselected.
- `pay-note` the note field (`id: payment-note`), multiline, two lines then it scrolls.
- `pay-date` the "Date, {dd Mon yyyy}" row opens a child "Date" sheet with Today, Yesterday and a calendar, closed with Done.
- `pay-save` Mark as paid writes the row (amount, method, date, note) and closes the sheet; Balance redraws.
- `pay-cancel` the X, labelled "Cancel", closes the sheet and writes nothing.
- `pay-nets` after payments, the Expenses summary tile, People's rows, Person's badge, the trip switcher and the Trips card all read nets with the payments counted; a person with a payment can't be removed.
- `pay-clear` the save that settles the last row turns the card into All square with "{n} payments recorded. Nothing left to settle." and wraps the raven in `id: coin-raven-celebrate` while it drops in; after leaving Balance and coming back the raven is still and the wrapper is gone. The Happy raven stands in for the coin pose until `raven-coin.webp` exists.
- `pay-toast` after a save Balance shows "{payer} paid {payee} {amount}" ("Tom paid you ¥9,200", the saved amount) with Undo for 5 s, 12 pt above the tab bar. Undo deletes the row and the settle-up row comes back.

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
- **Undo.** `Mark paid: Tom pays you, ¥9,200` → `Mark as paid` with the prefill. Result: the toast `Tom paid you ¥9,200` and `Settle up · 2 transfers`, then `Undo`. Result: `Tom pays you ¥9,200` back, `Settle up · 3 transfers`, no toast.
- **Partial, Bank, note, Yesterday.** `Mark paid: Tom pays you, ¥9,200` → title `Mark as paid` above the amount, `id: payment-amount` reading `9,200`, `After this, Tom is square with you` → type 5000 → `After this, Tom still owes you ¥4,200` → Bank → note "Paid back at the station" → `Date, .*` → Yesterday → Done → `Mark as paid` below the amount. Result: `Tom pays you ¥4,200`, still `Settle up · 3 transfers`, and the toast `Tom paid you ¥5,000`.
- **Full.** `Mark paid: Mai pays you, ¥9,200` → `Mark as paid` with the prefill. Result: `Settle up · 2 transfers`, no `Mai pays you ¥9,200`, and `You get back ¥13,400`.
- **Over.** `Mark paid: Tom pays you, ¥4,200` → type 10000. Result: `That's ¥5,800 more than Tom owes you.`, no `After this, .*`, and `Mark as paid` with `enabled: false`; Cancel saves nothing.
- **Nets everywhere.** `Expenses, tab, 1 of 3`. Result: `You get back .*13,400`. → `People: You and 3 others`. Result: `Tom, 1 expense, −¥4,200 owes`, `Mai, 1 expense, ¥0 all square`, `Linh, 1 expense, −¥9,200 owes`. → Tom's row. Result: `Owes ¥4,200` and `Remove from trip` with `enabled: false`. → Back, Back, `Open menu`. Result: `<trip>, JPY · 4 people · 1 expense, You get back ¥13,400`. → `launchApp`, `I've used it before`. Result: the card `<trip>, .*, spent ¥36,800, You get back ¥13,400`. Without payments these read +¥27,600 and −¥9,200.
- **Clear.** Tap the trip card → `Balance, tab, 2 of 3` → `Mark paid: Tom pays you, ¥4,200` → `Mark as paid`. Result: `Settle up · 1 transfer`, no `id: coin-raven-celebrate`. → `Mark paid: Linh pays you, ¥9,200` → `Mark as paid`. Result: `All square`, `4 payments recorded. Nothing left to settle.` and `id: coin-raven-celebrate`. → `Expenses, tab, 1 of 3`, back to Balance. Result: the same two lines and no `id: coin-raven-celebrate`.
- **Proof: stored rows.** Run `.claude/skills/verify-isotes/scripts/db.sh "SELECT f.name, t.name, p.amount, p.method, p.date, p.note FROM payments p JOIN members f ON f.id = p.from_member_id JOIN members t ON t.id = p.to_member_id WHERE p.trip_id = (SELECT id FROM trips WHERE name LIKE 'Flow payments %' ORDER BY created_at DESC LIMIT 1) ORDER BY p.created_at"`. Output: exactly four lines, `Tom|You|5000.0|bank|<yesterday>|Paid back at the station`, `Mai|You|9200.0|cash|<today>|`, `Tom|You|4200.0|cash|<today>|` and `Linh|You|9200.0|cash|<today>|`. Four lines also prove that Cancel and the over state wrote nothing and that Undo deleted Tom's full ¥9,200.

## Gotchas

- The sheet's title and its button both read "Mark as paid": tap the button with `below: { id: "payment-amount" }`.
- `assertNotVisible: "Mark paid"` passes even with the buttons on screen, because each button's element label is the whole "Mark paid: {sentence}, {amount}" string and text selectors are full-string regex.
- The sheet's close button is the X; its VoiceOver label is "Cancel".
- How's radio state: iOS reports it in the element's value ("radio button, checked"), and Maestro's `checked` stays false. Assert `text: "radio button, checked"` with `leftOf`/`rightOf` the option labels.
- The note is multiline, so Enter adds a newline: tap the pair tile to end editing. Its tree label merges with the placeholder, so tap it by `id: payment-note`.
- Two "Done" buttons: the number pad's and the date sheet's. Close the pad before opening the date row.
- Text selectors match a whole label, so a date check uses a regex: `Date, 08 .* 2026`.
- A left swipe on a People row that can't be removed lands as a tap and opens Person, so Remove's absence is checked on Person's disabled footer, not by swiping.
- The toast lasts 5 s and `db.sh` can't run inside a flow, so a row count before Undo comes from a run stopped after the save.
- Reduce Motion can be set headless (`xcrun simctl spawn <udid> defaults write com.apple.Accessibility ReduceMotionEnabled -bool true`, then a relaunch), but Reanimated then shows a dev-mode "Reduced motion setting is enabled" warning toast that swallows the flow's next tap. Check the still raven under Reduce Motion by hand, and set the value back to `false` afterwards.
