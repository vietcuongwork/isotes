import { getOwnerId } from "@/domain/memberHelpers";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef } from "react";

export default function useExpenseDetailScreen() {
  const { expenseId } = useLocalSearchParams<{
    tripId: string;
    expenseId: string;
  }>();
  const expenses = useExpenseSheetStore((s) => s.expenses);
  const members = useExpenseSheetStore((s) => s.members);
  const currency = useExpenseSheetStore((s) => s.currency);
  const leftRef = useRef(false);
  const seenRef = useRef(false); // the route's expense was in the store once

  const ownerId = getOwnerId(members);
  const initialIndex = expenses.findIndex((e) => e.id === expenseId);

  // A stale link: the store has loaded but never held this expense. One deleted here was seen first
  useEffect(() => {
    if (initialIndex !== -1) seenRef.current = true;
    if (
      expenses.length > 0 &&
      initialIndex === -1 &&
      !seenRef.current &&
      !leftRef.current
    ) {
      leftRef.current = true;
      router.back();
    }
  }, [expenses.length, initialIndex]);

  return { expenses, members, currency, ownerId, initialIndex };
}
