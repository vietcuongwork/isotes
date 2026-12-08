import {
  buildDaySeries,
  DaySeries,
} from "@/features/insights/helpers/buildDaySeries";
import { findBiggestExpense } from "@/features/insights/helpers/findBiggestExpense";
import { Expense } from "@/types/TExpense";

export type InsightsView =
  | { kind: "empty" }
  | { kind: "oneDay"; series: DaySeries; biggest: Expense }
  | { kind: "days"; series: DaySeries; biggest: Expense };

// oneDay means spending on exactly one date. Its range can still be two
// columns when that date was yesterday and the trip runs to today.
export function buildInsightsView({
  expenses,
  today,
}: {
  expenses: Expense[];
  today: string;
}): InsightsView {
  if (expenses.length === 0) return { kind: "empty" };
  const series = buildDaySeries({ expenses, today });
  const biggest = findBiggestExpense(expenses);
  const spendingDates = new Set(expenses.map((expense) => expense.date));
  return spendingDates.size === 1
    ? { kind: "oneDay", series, biggest }
    : { kind: "days", series, biggest };
}
