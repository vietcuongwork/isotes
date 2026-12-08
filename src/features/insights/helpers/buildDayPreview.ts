import { formatExpenseCount } from "@/domain/tripFormat";
import { formatAverageGap } from "@/features/insights/helpers/formatAverageGap";
import { formatDayPreviewTitle } from "@/features/insights/helpers/formatDayBarLabel";
import { Currency } from "@/types/TCreateTrip";
import { Activity, Expense, Member } from "@/types/TExpense";
import { formatDisplayAmount } from "@/utils/currency";

export interface DayPreviewRow {
  id: string;
  title: string;
  meta: string;
  amountText: string;
  activity: Activity;
}

export interface DayPreviewData {
  title: string;
  summary: string;
  rows: DayPreviewRow[];
  moreCount: number;
}

// Takes the trip's expenses and picks the day's own; only called for a
// day with a bar, so the day has at least one expense
export function buildDayPreview(input: {
  dateId: string;
  expenses: Expense[];
  members: Member[];
  average: number;
  currency: Currency;
}): DayPreviewData {
  const { dateId, expenses, average, currency } = input;
  const dayExpenses = expenses.filter((expense) => expense.date === dateId);
  const total = dayExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const totalText = formatDisplayAmount(
    total,
    currency.symbol,
    currency.decimalDigits,
  );
  return {
    title: formatDayPreviewTitle(dateId),
    summary: [
      totalText,
      formatExpenseCount(dayExpenses.length),
      formatAverageGap({ total, average, currency }),
    ].join(" · "),
    rows: [],
    moreCount: 0,
  };
}
