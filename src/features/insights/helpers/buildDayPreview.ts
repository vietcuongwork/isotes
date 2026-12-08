import { getExpenseTitle } from "@/domain/expenseTitle";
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

const MAX_ROWS = 5;

export interface DayPreviewData {
  title: string;
  summary: string;
  rows: DayPreviewRow[];
  moreCount: number;
}

// Biggest first. sort() is stable and the query lists a day newest first,
// so a tie keeps the Expenses list's order
export function sortDayExpenses(
  expenses: Expense[],
  dateId: string,
): Expense[] {
  return expenses
    .filter((expense) => expense.date === dateId)
    .sort((a, b) => b.amount - a.amount);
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
  const { dateId, expenses, members, average, currency } = input;
  const format = (amount: number) =>
    formatDisplayAmount(amount, currency.symbol, currency.decimalDigits);
  const dayExpenses = sortDayExpenses(expenses, dateId);
  const total = dayExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const rows = dayExpenses.slice(0, MAX_ROWS).map((expense) => {
    const payer = members.find(
      (member) => member.id === expense.paidByMemberId,
    );
    const meta = payer
      ? `${expense.activity.label} · ${payer.isOwner ? "You" : payer.name} paid`
      : expense.activity.label;
    return {
      id: expense.id,
      title: getExpenseTitle(expense),
      meta,
      amountText: format(expense.amount),
      activity: expense.activity,
    };
  });
  return {
    title: formatDayPreviewTitle(dateId),
    summary: [
      format(total),
      formatExpenseCount(dayExpenses.length),
      formatAverageGap({ total, average, currency }),
    ].join(" · "),
    rows,
    moreCount: Math.max(0, dayExpenses.length - MAX_ROWS),
  };
}
