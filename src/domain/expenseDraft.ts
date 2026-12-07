import { Expense, ExpenseDraft } from "@/types/TExpense";
import { formatAmountInput } from "@/utils/currency";

// A saved expense as the sheet's fields would hold it, so editing starts from what's stored
export function getDraftFromExpense(
  expense: Expense,
  decimalDigits: number,
): ExpenseDraft {
  const typed = (amount: number) =>
    formatAmountInput(String(amount), decimalDigits);
  const { splits, splitMethod } = expense;

  return {
    amount: typed(expense.amount),
    description: expense.description,
    activity: expense.activity,
    date: expense.date,
    paidByMemberId: expense.paidByMemberId,
    splitMethod,
    selectedMemberIds: splits.map((split) => split.memberId),
    splitAmounts:
      splitMethod === "amounts"
        ? Object.fromEntries(
            splits.map((s) => [s.memberId, typed(s.individualAmount)]),
          )
        : {},
    splitShares: Object.fromEntries(
      splits.map((s) => [
        s.memberId,
        splitMethod === "shares" ? (s.shares ?? 1) : 1,
      ]),
    ),
    paidCurrency: null,
    rateInput: "",
  };
}
