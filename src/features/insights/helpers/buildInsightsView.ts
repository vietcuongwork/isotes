import {
  ActivityMore,
  ActivityRow,
  buildActivityRows,
} from "@/features/insights/helpers/buildActivityRows";
import {
  buildDaySeries,
  DaySeries,
} from "@/features/insights/helpers/buildDaySeries";
import {
  buildPeopleShares,
  PersonShare,
} from "@/features/insights/helpers/buildPeopleShares";
import { findBiggestExpense } from "@/features/insights/helpers/findBiggestExpense";
import {
  OtherCurrencies,
  summarizeOtherCurrencies,
} from "@/features/insights/helpers/summarizeOtherCurrencies";
import { Expense, Member } from "@/types/TExpense";

interface SpendingView {
  series: DaySeries;
  biggest: Expense;
  activities: { rows: ActivityRow[]; more: ActivityMore | null };
  people: PersonShare[];
  otherCurrencies: OtherCurrencies | null;
}

export type InsightsView =
  | { kind: "empty" }
  | ({ kind: "oneDay" } & SpendingView)
  | ({ kind: "days" } & SpendingView);

// oneDay means spending on exactly one date. Its range can still be two
// columns when that date was yesterday and the trip runs to today.
export function buildInsightsView({
  expenses,
  today,
  members,
}: {
  expenses: Expense[];
  today: string;
  members: Member[];
}): InsightsView {
  if (expenses.length === 0) return { kind: "empty" };
  const spending: SpendingView = {
    series: buildDaySeries({ expenses, today }),
    biggest: findBiggestExpense(expenses),
    activities: buildActivityRows(expenses),
    people: buildPeopleShares({ expenses, members }),
    otherCurrencies: summarizeOtherCurrencies(expenses),
  };
  const spendingDates = new Set(expenses.map((expense) => expense.date));
  return spendingDates.size === 1
    ? { kind: "oneDay", ...spending }
    : { kind: "days", ...spending };
}
