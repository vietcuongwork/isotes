import { Expense, Member } from "@/types/TExpense";

export interface PersonShare {
  member: Member;
  amount: number;
  // amount ÷ the largest amount, 0 when everyone is at 0
  widthRatio: number;
}

// Each member's share is the sum of their splits' individualAmount, already
// in the trip currency. Rows go by amount, then member createdAt, so members
// with no share end up last at 0.
export function buildPeopleShares({
  expenses,
  members,
}: {
  expenses: Expense[];
  members: Member[];
}): PersonShare[] {
  const amountById = new Map<string, number>();
  for (const expense of expenses) {
    for (const split of expense.splits) {
      amountById.set(
        split.memberId,
        (amountById.get(split.memberId) ?? 0) + split.individualAmount,
      );
    }
  }

  const rows = members
    .map((member) => ({ member, amount: amountById.get(member.id) ?? 0 }))
    .sort(
      (a, b) => b.amount - a.amount || a.member.createdAt - b.member.createdAt,
    );
  const largest = rows[0]?.amount ?? 0;
  return rows.map((row) => ({
    ...row,
    widthRatio: largest > 0 ? row.amount / largest : 0,
  }));
}
