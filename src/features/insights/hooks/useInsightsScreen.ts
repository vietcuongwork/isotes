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

export default function useInsightsScreen() {
  const { tripId } = useGlobalSearchParams<{ tripId: string }>();

  const { data: tripRow, error } = useLiveQuery(getTripById(tripId));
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

  const today = toDateId(new Date());
  const view =
    expensesReadAt && membersReadAt
      ? buildInsightsView({ expenses, members })
      : undefined;

  if (__DEV__ && error) {
    console.error("[useInsightsScreen] Trip query failed", error);
  }

  return { trip, view, expenses, members, today };
}
