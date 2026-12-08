import { Expense } from "@/types/TExpense";

export interface DayTotal {
  dateId: string;
  total: number;
}

export interface DaySeries {
  kind: "ongoing" | "finished";
  days: DayTotal[]; // every calendar day in the range, oldest first
  total: number;
  average: number; // total / days.length
  highlightDateId: string; // the ink-900 bar
}

// Steps in local time from the Y/M/D parts, as parseDateId does, so a
// daylight-saving change can't repeat or skip a day.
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

// Every calendar day from first to last, empty days at 0
function fillDays(
  first: string,
  last: string,
  totals: Map<string, number>,
): DayTotal[] {
  const days: DayTotal[] = [];
  for (let dateId = first; dateId <= last; dateId = addDays(dateId, 1)) {
    days.push({ dateId, total: totals.get(dateId) ?? 0 });
  }
  return days;
}

// The earlier day wins a tie, because days run oldest first
function findBiggestDay(days: DayTotal[]): string {
  return days.reduce((biggest, day) =>
    day.total > biggest.total ? day : biggest,
  ).dateId;
}

// Only called with at least one expense. Date ids compare as strings.
export function buildDaySeries({
  expenses,
  today,
}: {
  expenses: Expense[];
  today: string;
}): DaySeries {
  const dates = expenses.map((expense) => expense.date).sort();
  const first = dates[0];
  const last = dates[dates.length - 1];
  const isOngoing = last === today || last === addDays(today, -1);

  const days = fillDays(
    first,
    isOngoing ? today : last,
    totalsByDate(expenses),
  );
  const total = days.reduce((sum, day) => sum + day.total, 0);

  return {
    kind: isOngoing ? "ongoing" : "finished",
    days,
    total,
    average: total / days.length,
    highlightDateId: isOngoing ? today : findBiggestDay(days),
  };
}
