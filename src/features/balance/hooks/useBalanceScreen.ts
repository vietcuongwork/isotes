import { getExpensesByTripId } from "@/db/expenses";
import { getMembersByTripId } from "@/db/members";
import { getTripById } from "@/db/trips";
import {
  transformExpenseRow,
  transformMemberRow,
  transformTripRow,
} from "@/domain/transforms";
import { getBalanceView } from "@/features/balance/helpers/getBalanceView";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { useGlobalSearchParams } from "expo-router";
import { useMemo } from "react";

// One live query per concern (ADR 0005). Balance has no draft, so no store writes.
export default function useBalanceScreen() {
  // Global, not local: a tab other than the first gets no params from the
  // tab bar, so its local tripId is undefined. why: [[Debug_balance-tab-trip-id]]
  const { tripId } = useGlobalSearchParams<{ tripId: string }>();

  const { data: tripRow, error } = useLiveQuery(getTripById(tripId));
  const { data: memberRows } = useLiveQuery(getMembersByTripId(tripId));
  const { data: expenseRows } = useLiveQuery(getExpensesByTripId(tripId));

  const trip = useMemo(
    () => (tripRow ? transformTripRow(tripRow) : undefined),
    [tripRow],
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
      trip && getBalanceView({ members, expenses, currency: trip.currency }),
    [trip, members, expenses],
  );

  if (__DEV__ && error) {
    console.error("[useBalanceScreen] Trip query failed", error);
  }

  return { trip, members, view };
}
