import {
  getMemberNetForTrip,
  getTripCardState,
  PaymentFlow,
  TripCardState,
} from "@/domain/tripBalance";
import { Expense } from "@/types/TExpense";
import { roundToDecimals } from "@/utils/currency";

export interface TripHomeSummary {
  total: number;
  count: number;
  share: number;
  balance: number;
  state: TripCardState;
}

export interface ExpenseDay {
  dateId: string;
  total: number;
  expenses: Expense[];
}

export function groupExpensesByDay(expenses: Expense[]): ExpenseDay[] {
  const days: ExpenseDay[] = [];

  for (const expense of expenses) {
    const lastDay = days[days.length - 1];
    if (lastDay?.dateId === expense.date) {
      lastDay.expenses.push(expense);
      lastDay.total += expense.amount;
    } else {
      days.push({
        dateId: expense.date,
        total: expense.amount,
        expenses: [expense],
      });
    }
  }

  return days;
}

export function formatDayHeader(dateId: string, now: Date): string {
  const day = new Date(`${dateId}T00:00`);
  const isThisYear = day.getFullYear() === now.getFullYear();
  return day.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: isThisYear ? undefined : "numeric",
  });
}

export function formatPeopleLabel(count: number): string {
  const others = count - 1;
  if (others === 0) return "Just you";
  return `You and ${others} ${others === 1 ? "other" : "others"}`;
}

export function getTripSummary(
  expenses: Expense[],
  payments: PaymentFlow[],
  viewerMemberId: string,
  decimalDigits: number,
): TripHomeSummary {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const share = expenses.reduce(
    (sum, expense) =>
      sum +
      (expense.splits.find((split) => split.memberId === viewerMemberId)
        ?.individualAmount ?? 0),
    0,
  );
  const balance = roundToDecimals(
    getMemberNetForTrip(expenses, viewerMemberId, payments),
    decimalDigits,
  );
  const state = getTripCardState({
    expenseCount: expenses.length,
    paymentCount: payments.length,
    balance,
    decimalDigits,
  });

  return { total, count: expenses.length, share, balance, state };
}
