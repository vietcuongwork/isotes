import { Expense } from "@/types/TExpense";

export interface DayTotal {
  dateId: string;
  total: number;
}

export interface DaySeries {
  days: DayTotal[];
  total: number;
  average: number;
  highlightDateId: string;
  firstDateId: string;
  lastDateId: string;
  spanDays: number;
}

function addDays(dateId: string, count: number): string {
  const [year, month, day] = dateId.split("-").map(Number);
  const date = new Date(year, month - 1, day + count);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

function totalsByDate(expenses: Expense[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    totals.set(expense.date, (totals.get(expense.date) ?? 0) + expense.amount);
  }
  return totals;
}

function countSpanDays(first: string, last: string): number {
  let count = 1;
  for (let dateId = first; dateId < last; dateId = addDays(dateId, 1)) {
    count += 1;
  }
  return count;
}

function findBiggestDay(days: DayTotal[]): string {
  return days.reduce((biggest, day) =>
    day.total > biggest.total ? day : biggest,
  ).dateId;
}

export function buildDaySeries({
  expenses,
}: {
  expenses: Expense[];
}): DaySeries {
  const days = [...totalsByDate(expenses)]
    .map(([dateId, total]) => ({ dateId, total }))
    .sort((a, b) => a.dateId.localeCompare(b.dateId));
  const firstDateId = days[0].dateId;
  const lastDateId = days[days.length - 1].dateId;
  const total = days.reduce((sum, day) => sum + day.total, 0);

  return {
    days,
    total,
    average: total / days.length,
    highlightDateId: findBiggestDay(days),
    firstDateId,
    lastDateId,
    spanDays: countSpanDays(firstDateId, lastDateId),
  };
}
