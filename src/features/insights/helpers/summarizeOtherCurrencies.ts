import { Expense } from "@/types/TExpense";

export interface OtherCurrencies {
  amount: number;
  codes: string[];
}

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
