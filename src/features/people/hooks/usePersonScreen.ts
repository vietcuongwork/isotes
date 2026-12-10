import {
  canRemovePerson,
  formatNetBadge,
  formatPersonSummary,
  getPersonExpenses,
  getPersonSummaries,
} from "@/features/people/helpers/peopleHelpers";
import { getExpenseTitle } from "@/domain/expenseTitle";
import { getOwnerId } from "@/domain/memberHelpers";
import { getPaymentHistory } from "@/domain/paymentHistory";
import { getPaymentHistoryView } from "@/domain/paymentHistoryView";
import useDeletePerson from "@/features/people/hooks/useDeletePerson";
import { EXPO_ROUTER } from "@/navigation/route";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { getPaymentsByTripId } from "@/db/payments";
import { transformPaymentRow } from "@/domain/transforms";
import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { formatDisplayAmount } from "@/utils/currency";
import { formatShortDate } from "@/utils/date";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef } from "react";

export default function usePersonScreen() {
  const { tripId, memberId, section } = useLocalSearchParams<{
    tripId: string;
    memberId: string;
    section?: string;
  }>();
  const members = useExpenseSheetStore((s) => s.members);
  const expenses = useExpenseSheetStore((s) => s.expenses);
  const currency = useExpenseSheetStore((s) => s.currency);
  const deletePerson = useDeletePerson();
  const leavingRef = useRef(false); // the footer sets it before its delete
  // Payments aren't in the expense sheet store, so this screen reads its own
  const { data: paymentRows } = useLiveQuery(getPaymentsByTripId(tripId));
  const payments = useMemo(
    () => (paymentRows ?? []).map(transformPaymentRow),
    [paymentRows],
  );

  const person = useMemo(
    () =>
      getPersonSummaries(members, expenses, payments).find(
        (p) => p.id === memberId,
      ),
    [members, expenses, payments, memberId],
  );
  const rows = useMemo(() => {
    const now = new Date();
    return getPersonExpenses(memberId, expenses).map((expense) => {
      const payer = members.find((m) => m.id === expense.paidByMemberId);
      const payerText = payer?.isOwner
        ? "You paid"
        : `${payer?.name ?? ""} paid`;
      return {
        id: expense.id,
        title: getExpenseTitle(expense),
        meta: `${payerText} · ${formatShortDate(expense.date, now)}`,
        share: formatDisplayAmount(
          expense.share,
          currency.symbol,
          currency.decimalDigits,
        ),
      };
    });
  }, [memberId, expenses, members, currency]);

  const history = useMemo(
    () =>
      getPaymentHistoryView({
        history: getPaymentHistory({
          expenses,
          payments,
          memberId,
          decimalDigits: currency.decimalDigits,
        }),
        members,
        currency,
        now: new Date(),
      }),
    [expenses, payments, memberId, members, currency],
  );

  const summary = person ? formatPersonSummary(person, currency) : null;

  const ownerId = getOwnerId(members);

  const handleRemove = async () => {
    leavingRef.current = true; // the live query will drop them; the missing-person effect must not go back too
    try {
      await deletePerson(memberId, ownerId); // sets the toast's person on success; "not-found" sets nothing
      router.dismissTo(EXPO_ROUTER.PEOPLE(tripId));
    } catch (error) {
      leavingRef.current = false; // spec: the screen stays, the error logs in dev
      throw error;
    }
  };

  // No path reaches a missing person today; a removal sets leavingRef and navigates itself
  useEffect(() => {
    if (!person && !leavingRef.current) router.back();
  }, [person]);

  return {
    tripId,
    members,
    expenses,
    payments,
    currency,
    person,
    rows,
    history,
    scrollToPayments: section === "payments",
    count: summary?.count ?? "",
    badge: summary ? formatNetBadge(summary.net) : null,
    handleRemove,
    canRemove: person !== undefined && canRemovePerson(person),
    hasFooter: person !== undefined && !person.isOwner,
  };
}
