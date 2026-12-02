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

  const ownerId = getOwnerId(members);
  const initialIndex = expenses.findIndex((e) => e.id === expenseId);

  // A stale link: the store has loaded but doesn't hold this expense
  useEffect(() => {
    if (expenses.length > 0 && initialIndex === -1 && !leftRef.current) {
      leftRef.current = true;
      router.back();
    }
  }, [expenses.length, initialIndex]);

  return { expenses, members, currency, ownerId, initialIndex };
}
