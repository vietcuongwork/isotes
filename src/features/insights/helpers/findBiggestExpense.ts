import { Expense } from "@/types/TExpense";

function isBigger(candidate: Expense, current: Expense): boolean {
  if (candidate.amount !== current.amount) {
    return candidate.amount > current.amount;
  }
  if (candidate.date !== current.date) return candidate.date < current.date;
  return candidate.createdAt < current.createdAt;
}

// The largest amount; a tie goes to the earlier date, then the earlier
// createdAt. The query's date-descending order can't decide it.
export function findBiggestExpense(expenses: Expense[]): Expense {
  return expenses.reduce((biggest, expense) =>
    isBigger(expense, biggest) ? expense : biggest,
  );
}
