import { getDefaultExpenseSplit } from "@/domain/defaultSplit";
import { resolveSplitAmounts } from "@/features/addExpense/split/helpers/splitHelpers";
import { draftInitialState } from "@/stores/useExpenseSheetStore";
import {
  ExpenseDraft,
  ExpenseSheetErrors,
  Member,
  SplitSelection,
} from "@/types/TExpense";
import { parseAmountInput, roundToDecimals } from "@/utils/currency";

// What a draft needs from the trip to resolve its split
type DraftContext = { members: Member[]; decimalDigits: number };

// The draft Add expense starts from: the empty one, seeded from the members once
// they load (getDefaultExpenseSplit needs at least one)
export function getAddBaseline(members: Member[]): ExpenseDraft {
  if (members.length === 0) return draftInitialState;
  return { ...draftInitialState, ...getDefaultExpenseSplit(members) };
}

// The values a save would write, so retyping one in another form changes nothing
function getResolvedDraft(draft: ExpenseDraft, context: DraftContext) {
  const amount = parseAmountInput(draft.amount);
  const rows = resolveSplitAmounts(
    context.members,
    draft.splitMethod,
    amount,
    context.decimalDigits,
    draft,
    draft.paidByMemberId,
  );

  return {
    amount,
    description: draft.description,
    date: draft.date,
    activityId: draft.activity.id,
    paidByMemberId: draft.paidByMemberId,
    splitMethod: draft.splitMethod,
    rows: rows
      .map((row) => [row.memberId, row.individualAmount, row.shares ?? null])
      .sort(([a], [b]) => String(a).localeCompare(String(b))),
  };
}

export function getIsDraftChanged(
  draft: ExpenseDraft,
  baseline: ExpenseDraft,
  context: DraftContext,
): boolean {
  return (
    JSON.stringify(getResolvedDraft(draft, context)) !==
    JSON.stringify(getResolvedDraft(baseline, context))
  );
}

export function validateExpenseSheet(
  params: Pick<
    ExpenseDraft,
    | "amount"
    | "paidByMemberId"
    | "splitMethod"
    | "selectedMemberIds"
    | "splitAmounts"
    | "splitShares"
  > &
    DraftContext,
): ExpenseSheetErrors {
  const {
    amount,
    paidByMemberId,
    splitMethod,
    members,
    selectedMemberIds,
    splitAmounts,
    splitShares,
    decimalDigits,
  } = params;

  const totalAmount = parseAmountInput(amount);
  const errors: ExpenseSheetErrors = {
    amount: false,
    paidByMemberId: false,
    split: false,
  };

  if (totalAmount <= 0) errors.amount = true;
  if (!paidByMemberId) errors.paidByMemberId = true;

  const selection: SplitSelection = {
    selectedMemberIds,
    splitAmounts,
    splitShares,
  };

  if (selectedMemberIds.length === 0) {
    errors.split = true;
  } else {
    const rows = resolveSplitAmounts(
      members,
      splitMethod,
      totalAmount,
      decimalDigits,
      selection,
      paidByMemberId,
    );
    const sum = roundToDecimals(
      rows.reduce((total, row) => total + row.individualAmount, 0),
      decimalDigits,
    );
    const sumMismatch = roundToDecimals(sum - totalAmount, decimalDigits) !== 0;
    const hasNegativeRow = rows.some((row) => row.individualAmount < 0);
    if (sumMismatch || hasNegativeRow) errors.split = true;
  }

  return errors;
}
