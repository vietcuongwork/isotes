import { getExpensesByTripId } from "@/db/expenses";
import { getMembersByTripId } from "@/db/members";
import { getPaymentsByTripId } from "@/db/payments";
import { getTripById } from "@/db/trips";
import { getDefaultExpenseSplit } from "@/domain/defaultSplit";
import { getOwnerId } from "@/domain/memberHelpers";
import {
  transformExpenseRow,
  transformMemberRow,
  transformPaymentRow,
  transformTripRow,
} from "@/domain/transforms";
import { useAddPersonStore } from "@/stores/useAddPersonStore";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo } from "react";

export default function useExpensesScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();

  const { data: trip, error } = useLiveQuery(getTripById(tripId));
  const { data: memberRows } = useLiveQuery(getMembersByTripId(tripId));
  const { data: expenseRows } = useLiveQuery(getExpensesByTripId(tripId));
  const { data: paymentRows } = useLiveQuery(getPaymentsByTripId(tripId));
  const setCurrency = useExpenseSheetStore((s) => s.setCurrency);
  const setMembers = useExpenseSheetStore((s) => s.setMembers);
  const setTripName = useExpenseSheetStore((s) => s.setTripName);
  const setExpenses = useExpenseSheetStore((s) => s.setExpenses);
  const paidByMemberId = useExpenseSheetStore((s) => s.paidByMemberId);
  const setPaidByMemberId = useExpenseSheetStore((s) => s.setPaidByMemberId);
  const setSelectedMemberIds = useExpenseSheetStore(
    (s) => s.setSelectedMemberIds,
  );
  const setSplitShares = useExpenseSheetStore((s) => s.setSplitShares);
  const reset = useExpenseSheetStore((s) => s.reset);
  const resetAddPerson = useAddPersonStore((s) => s.reset);

  const transformedTrip = useMemo(
    () => (trip ? transformTripRow(trip) : undefined),
    [trip],
  );

  const transformedExpenses = useMemo(
    () => (expenseRows ?? []).map(transformExpenseRow),
    [expenseRows],
  );

  const transformedPayments = useMemo(
    () => (paymentRows ?? []).map(transformPaymentRow),
    [paymentRows],
  );

  const transformedMembers = useMemo(
    () => (memberRows ?? []).map(transformMemberRow),
    [memberRows],
  );

  const viewerMemberId = getOwnerId(transformedMembers);

  if (__DEV__ && error) {
    console.error("[useExpensesScreen] Trip query failed", error);
  }

  useEffect(() => {
    if (transformedTrip) {
      setCurrency(transformedTrip.currency);
      setTripName(transformedTrip.name);
    }
  }, [transformedTrip, setCurrency, setTripName]);

  useEffect(() => {
    setExpenses(transformedExpenses);
  }, [transformedExpenses, setExpenses]);

  useEffect(() => {
    if (transformedMembers.length === 0) return;

    setMembers(transformedMembers);

    if (paidByMemberId) return;

    const defaults = getDefaultExpenseSplit(transformedMembers);
    setPaidByMemberId(defaults.paidByMemberId);
    setSelectedMemberIds(defaults.selectedMemberIds);
    setSplitShares(defaults.splitShares);
  }, [
    transformedMembers,
    paidByMemberId,
    setMembers,
    setPaidByMemberId,
    setSelectedMemberIds,
    setSplitShares,
  ]);

  useEffect(() => {
    return () => {
      reset();
      resetAddPerson();
    };
  }, [reset, resetAddPerson]);

  return {
    transformedTrip,
    transformedExpenses,
    transformedMembers,
    transformedPayments,
    viewerMemberId,
  };
}
