import { Expense } from "@/types/TExpense";

export interface OtherCurrencies {
  // trip-currency sum of the expenses paid in another currency
  amount: number;
  // each paid code once, in first-use order
  codes: string[];
}

// Null when every expense is in the trip currency. Codes go by first use
// (oldest date, then createdAt), not the query's newest-first order.
export function summarizeOtherCurrencies(
  expenses: Expense[],
): OtherCurrencies | null {
  const paid = expenses
    .filter((expense) => expense.paid !== null)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
  if (paid.length === 0) return null;

  const codes: string[] = [];
  for (const expense of paid) {
    const code = expense.paid?.currency.code;
    if (code && !codes.includes(code)) codes.push(code);
  }
  return {
    amount: paid.reduce((sum, expense) => sum + expense.amount, 0),
    codes,
  };
}
