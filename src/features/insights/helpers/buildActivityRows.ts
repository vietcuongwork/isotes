import { ACTIVITIES } from "@/domain/activities";
import { Activity, Expense } from "@/types/TExpense";

// An ink shade from colors.ink, one per stacked-bar segment in row order
export type ActivityFill = 900 | 700 | 500 | 300 | 100;

export interface ActivityRow {
  activity: Activity;
  amount: number;
  percent: number;
  fill: ActivityFill;
}

export interface ActivityMore {
  count: number;
  amount: number;
  percent: number;
  rows: ActivityRow[];
}

const FILLS: ActivityFill[] = [900, 700, 500, 300];
const LAST_FILL: ActivityFill = 100;
const MAX_ROWS = 5;
const ROWS_BEFORE_MORE = 4;

// Rows by amount, ties in ACTIVITIES order. Past 5 activities, the top 4
// stay and the rest fold into "n more". Percentages use largest-remainder
// rounding, so they add up to 100.
export function buildActivityRows(expenses: Expense[]): {
  rows: ActivityRow[];
  more: ActivityMore | null;
} {
  const amountById = new Map<string, number>();
  for (const expense of expenses) {
    const id = expense.activity.id;
    amountById.set(id, (amountById.get(id) ?? 0) + expense.amount);
  }

  const sorted = ACTIVITIES.filter(
    (activity) => (amountById.get(activity.id) ?? 0) > 0,
  )
    .map((activity) => ({ activity, amount: amountById.get(activity.id) ?? 0 }))
    // Array.sort is stable, so equal amounts keep the ACTIVITIES order
    .sort((a, b) => b.amount - a.amount);

  const total = sorted.reduce((sum, row) => sum + row.amount, 0);
  const percents = largestRemainderPercents(
    sorted.map((row) => row.amount),
    total,
  );
  const all: ActivityRow[] = sorted.map((row, index) => ({
    ...row,
    percent: percents[index],
    fill: FILLS[index] ?? LAST_FILL,
  }));

  if (all.length <= MAX_ROWS) return { rows: all, more: null };

  const rest = all.slice(ROWS_BEFORE_MORE);
  return {
    rows: all.slice(0, ROWS_BEFORE_MORE),
    more: {
      count: rest.length,
      amount: rest.reduce((sum, row) => sum + row.amount, 0),
      percent: rest.reduce((sum, row) => sum + row.percent, 0),
      rows: rest,
    },
  };
}

// Floors each share, then gives the leftover points to the largest
// remainders. Equal remainders go to the earlier row.
function largestRemainderPercents(amounts: number[], total: number): number[] {
  const exact = amounts.map((amount) => (amount * 100) / total);
  const percents = exact.map(Math.floor);
  const leftover = 100 - percents.reduce((sum, percent) => sum + percent, 0);
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - percents[index] }))
    .sort((a, b) => b.remainder - a.remainder);
  for (const { index } of byRemainder.slice(0, leftover)) {
    percents[index] += 1;
  }
  return percents;
}
