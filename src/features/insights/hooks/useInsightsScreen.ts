import { getExpensesByTripId } from "@/db/expenses";
import { getMembersByTripId } from "@/db/members";
import { getTripById } from "@/db/trips";
import {
  transformExpenseRow,
  transformMemberRow,
  transformTripRow,
} from "@/domain/transforms";
import { buildInsightsView } from "@/features/insights/helpers/buildInsightsView";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { useGlobalSearchParams } from "expo-router";
import { useMemo } from "react";

// One live query per concern, as useExpensesScreen does (ADR 0005)
export default function useInsightsScreen() {
  // The tab bar opens this tab with no params of its own, so tripId comes
  // from the parent [tripId] segment in the URL
  const { tripId } = useGlobalSearchParams<{ tripId: string }>();

  const { data: tripRow, error } = useLiveQuery(getTripById(tripId));
  // A list query's data starts as [], so updatedAt tells the first read
  // apart from a trip with no members or no expenses
  const { data: memberRows, updatedAt: membersReadAt } = useLiveQuery(
    getMembersByTripId(tripId),
  );
  const { data: expenseRows, updatedAt: expensesReadAt } = useLiveQuery(
    getExpensesByTripId(tripId),
  );

  const trip = useMemo(
    () => (tripRow ? transformTripRow(tripRow) : undefined),
    [tripRow],
  );
  const members = useMemo(
    () => memberRows.map(transformMemberRow),
    [memberRows],
  );
  const expenses = useMemo(
    () => expenseRows.map(transformExpenseRow),
    [expenseRows],
  );

  // Read on each render, so a screen left open past midnight moves on
  const today = toDateId(new Date());
  const view =
    expensesReadAt && membersReadAt
      ? buildInsightsView({ expenses, today, members })
      : undefined;

  if (__DEV__ && error) {
    console.error("[useInsightsScreen] Trip query failed", error);
  }

  return { trip, view, expenses, members };
}
