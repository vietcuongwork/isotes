import { getExpensesByTripId } from "@/db/expenses";
import { getMembersByTripId } from "@/db/members";
import { getPaymentsByTripId } from "@/db/payments";
import { getTripById } from "@/db/trips";
import {
  transformExpenseRow,
  transformMemberRow,
  transformPaymentRow,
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
  const { data: paymentRows } = useLiveQuery(getPaymentsByTripId(tripId));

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
  const payments = useMemo(
    () => (paymentRows ?? []).map(transformPaymentRow),
    [paymentRows],
  );
  const view = useMemo(
    () =>
      trip &&
      getBalanceView({
        members,
        expenses,
        currency: trip.currency,
        payments,
        now: new Date(),
      }),
    [trip, members, expenses, payments],
  );

  if (__DEV__ && error) {
    console.error("[useBalanceScreen] Trip query failed", error);
  }

  return { trip, members, expenses, payments, view };
}
