# Balances

A user opens a trip's Balance tab and reads the trip total, their own net as a chip, and a settle-up card that lists the fewest transfers that square everyone, each as a sentence ("Linh pays you") and an amount. The tab updates on its own after an expense changes.

## Sub-features

- `bal-header` "{trip} balance", the total line ("¥4,500 across 2 expenses" or "No expenses yet") and the "You get back" / "You owe" chip, absent when your net is zero.
- `bal-settle` "Settle up · {n} transfers" with "fewest transfers", one row per transfer, each one VoiceOver element labelled "{sentence} {amount}", with a sibling Mark paid button labelled "Mark paid: {sentence}, {amount}" that opens the Mark as paid sheet (`features/payments.md`).
- `bal-live` an edit on the Expenses tab shows on Balance with no relaunch.

## How to get to it (user POV)

- A trip's tab bar: "Balance, tab, 2 of 3".

## Driving it with Maestro

Preconditions:

- `scripts/doctor.sh` → `doctor: ok`.
- No MCP steps planned for the rest of this session.

- **Run it.** Run SKILL.md's "Whole flow" command with `balances` (`flows/balances.yaml`).
- **Trip.** Creates `Flow balances <MM-DD HH:mm>` in JPY and adds Mai and Linh from the People screen. Then "Lunch" ¥3,000 paid by You and "Taxi" ¥1,500 paid by Mai, each split equally between three.
- **Balance.** `Balance, tab, 2 of 3`. Result: `Flow balances .* balance`, `¥4,500 across 2 expenses`, `You get back ¥1,500`, `Settle up · 1 transfer`, `Linh pays you ¥1,500`, and `Mark paid: Linh pays you, ¥1,500`.
- **Edit and come back.** `Expenses, tab, 1 of 3` → `Taxi, Mai paid, ¥1,500.*` → `Edit expense` → change it to 3,000 → `Save changes` → `Back` → `Balance, tab, 2 of 3`. Result: `Settle up · 2 transfers`, `Linh pays you ¥1,000`, `Linh pays Mai ¥1,000` (a tie goes to You first).
- **Proof: stored rows.** Run `.claude/skills/verify-isotes/scripts/db.sh "select e.amount, s.member_id, s.individual_amount from expenses e join expense_splits s on s.expense_id = e.id join trips t on t.id = e.trip_id where t.name like 'Flow balances %' order by t.created_at desc, e.created_at"`. Output: the first six rows read `3000.0|<id>|1000.0`.
- **Proof: row labels.** A filtered tree read (SKILL.md "Tree read") grepping `pays` lists each row's joined label with its bounds.

## Gotchas

- The settle rows are grouped elements: select a row by its full label ("Linh pays you ¥1,000"), not its sentence or amount alone.
- `label-read.sh` reads placeholders only; it finds nothing on this screen.
- Two runs in one minute share a trip name; the db query orders by `created_at` for that reason.
