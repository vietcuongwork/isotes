import { Expense, Split } from "@/types/TExpense";
import { roundToDecimals } from "@/utils/currency";

export type MemberNet = { memberId: string; net: number };

export type PaymentFlow = {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
};

export function getMemberNetForTrip(
  expenses: Expense[],
  memberId: string,
  payments: PaymentFlow[],
): number {
  const expensesNet = expenses.reduce(
    (total, expense) =>
      total + getMemberNetForExpense(expense, expense.splits, memberId),
    0,
  );
  return expensesNet + getMemberNetForPayments(payments, memberId);
}

function getMemberNetForPayments(
  payments: PaymentFlow[],
  memberId: string,
): number {
  return payments.reduce((total, payment) => {
    if (payment.fromMemberId === memberId) return total + payment.amount;
    if (payment.toMemberId === memberId) return total - payment.amount;
    return total;
  }, 0);
}

export type TripCardState = "get" | "owe" | "square" | "empty";

export function getTripCardState(input: {
  expenseCount: number;
  paymentCount: number;
  balance: number;
  decimalDigits: number;
}): TripCardState {
  if (input.expenseCount === 0 && input.paymentCount === 0) return "empty";

  const balance = roundToDecimals(input.balance, input.decimalDigits);
  if (balance > 0) return "get";
  if (balance < 0) return "owe";
  return "square";
}

export function getMemberNetForExpense(
  expense: Pick<Expense, "paidByMemberId" | "amount">,
  splits: Pick<Split, "memberId" | "individualAmount">[],
  memberId: string,
): number {
  const memberSplit = splits.find((s) => s.memberId === memberId);
  const isPayer = expense.paidByMemberId === memberId;

  if (isPayer) return expense.amount - (memberSplit?.individualAmount ?? 0);
  if (memberSplit) return -memberSplit.individualAmount;
  return 0;
}
