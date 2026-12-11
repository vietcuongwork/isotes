import { getExpensesByTripId } from "@/db/expenses";
import { getMembersByTripId } from "@/db/members";
import { getTripById } from "@/db/trips";
import { getOwnerId } from "@/domain/memberHelpers";
import {
  transformExpenseRow,
  transformMemberRow,
  transformTripRow,
} from "@/domain/transforms";
import { buildActivityExpensesView } from "@/features/expenses/helpers/buildActivityExpensesView";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { useLocalSearchParams } from "expo-router";
import { useMemo } from "react";

// Reads the whole trip, as Expenses does: the caption's percent needs the
// trip total. No payments: this screen has no summary tiles
export default function useActivityExpensesScreen() {
  const { tripId, activityId } = useLocalSearchParams<{
    tripId: string;
    activityId: string;
  }>();

  const { data: trip, error } = useLiveQuery(getTripById(tripId));
  const { data: memberRows } = useLiveQuery(getMembersByTripId(tripId));
  const { data: expenseRows } = useLiveQuery(getExpensesByTripId(tripId));

  const transformedTrip = useMemo(
    () => (trip ? transformTripRow(trip) : undefined),
    [trip],
  );
  const members = useMemo(
    () => (memberRows ?? []).map(transformMemberRow),
    [memberRows],
  );
  const expenses = useMemo(
    () => (expenseRows ?? []).map(transformExpenseRow),
    [expenseRows],
  );
  const view = useMemo(
    () =>
      transformedTrip
        ? buildActivityExpensesView({
            expenses,
            activityId,
            currency: transformedTrip.currency,
          })
        : undefined,
    [expenses, activityId, transformedTrip],
  );

  const viewerMemberId = getOwnerId(members);

  if (__DEV__ && error) {
    console.error("[useActivityExpensesScreen] Trip query failed", error);
  }

  return { trip: transformedTrip, members, viewerMemberId, view };
}
