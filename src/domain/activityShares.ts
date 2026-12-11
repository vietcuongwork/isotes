import { ACTIVITIES } from "@/domain/activities";
import { Activity, Expense } from "@/types/TExpense";

export interface ActivityShare {
  activity: Activity;
  amount: number;
  percent: number;
}

// Activities with spending, by amount, ties in ACTIVITIES order. Percents
// use largest-remainder rounding, so they add up to 100. Insights' By
// activity rows and the activity expenses caption both read these
export function activityShares(expenses: Expense[]): ActivityShare[] {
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
  return sorted.map((row, index) => ({ ...row, percent: percents[index] }));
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
