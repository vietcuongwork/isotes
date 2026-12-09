import { getExpenseTitle } from "@/domain/expenseTitle";
import { formatExpenseCount } from "@/domain/tripFormat";
import { sortDayExpenses } from "@/features/insights/helpers/buildDayPreview";
import { formatDayPreviewTitle } from "@/features/insights/helpers/formatDayBarLabel";
import { Currency } from "@/types/TCreateTrip";
import { Expense } from "@/types/TExpense";
import { formatDisplayAmount } from "@/utils/currency";

// "Lisbon · Fri, Nov 20\n€185.00 over 7 expenses\nDinner at Ramiro €50.00\n…"
// Every expense, no payer, no "+n more" cut
export function formatDayShareText(input: {
  tripName: string;
  dateId: string;
  expenses: Expense[];
  currency: Currency;
}): string {
  const { tripName, dateId, expenses, currency } = input;
  const format = (amount: number) =>
    formatDisplayAmount(amount, currency.symbol, currency.decimalDigits);
  const dayExpenses = sortDayExpenses(expenses, dateId);
  const total = dayExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  return [
    `${tripName} · ${formatDayPreviewTitle(dateId)}`,
    `${format(total)} over ${formatExpenseCount(dayExpenses.length)}`,
    ...dayExpenses.map(
      (expense) => `${getExpenseTitle(expense)} ${format(expense.amount)}`,
    ),
  ].join("\n");
}
