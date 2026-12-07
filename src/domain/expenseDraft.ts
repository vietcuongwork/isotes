import { RATE_MAX_DECIMALS } from "@/domain/currencyLens";
import { Expense, ExpenseDraft } from "@/types/TExpense";
import { formatAmountInput } from "@/utils/currency";

// A saved expense as the sheet's fields would hold it, so editing starts from
// what's stored. Under the lens the amounts are the paid ones, in the paid
// currency's decimals ("20.00"), and the rate is the stored number.
export function getDraftFromExpense(
  expense: Expense,
  decimalDigits: number,
): ExpenseDraft {
  const { splits, splitMethod, paid } = expense;
  const typed = paid
    ? (amount: number) =>
        formatAmountInput(
          amount.toFixed(paid.currency.decimalDigits),
          paid.currency.decimalDigits,
        )
    : (amount: number) => formatAmountInput(String(amount), decimalDigits);

  return {
    amount: typed(paid ? paid.amount : expense.amount),
    description: expense.description,
    activity: expense.activity,
    date: expense.date,
    paidByMemberId: expense.paidByMemberId,
    splitMethod,
    selectedMemberIds: splits.map((split) => split.memberId),
    splitAmounts:
      splitMethod === "amounts"
        ? Object.fromEntries(
            splits.map((s) => [
              s.memberId,
              typed(paid ? (s.paidIndividualAmount ?? 0) : s.individualAmount),
            ]),
          )
        : {},
    splitShares: Object.fromEntries(
      splits.map((s) => [
        s.memberId,
        splitMethod === "shares" ? (s.shares ?? 1) : 1,
      ]),
    ),
    paidCurrency: paid ? paid.currency : null,
    rateInput: paid
      ? formatAmountInput(String(paid.rate), RATE_MAX_DECIMALS)
      : "",
    rateSource: paid ? { kind: "saved" } : { kind: "none" },
  };
}
