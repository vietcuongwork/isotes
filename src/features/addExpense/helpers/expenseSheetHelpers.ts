import { convertToTrip, parseRateInput } from "@/domain/currencyLens";
import { getDefaultExpenseSplit } from "@/domain/defaultSplit";
import {
  convertSplitAmounts,
  resolveSplitAmounts,
} from "@/features/addExpense/split/helpers/splitHelpers";
import { draftInitialState } from "@/stores/useExpenseSheetStore";
import {
  ExpenseDraft,
  ExpenseSheetErrors,
  Member,
  SplitSelection,
} from "@/types/TExpense";
import {
  MAX_INTEGER_DIGITS,
  parseAmountInput,
  roundToDecimals,
} from "@/utils/currency";

// What a draft needs from the trip to resolve its split
type DraftContext = { members: Member[]; decimalDigits: number };

// The draft Add expense starts from: the empty one, seeded from the members once
// they load (getDefaultExpenseSplit needs at least one)
export function getAddBaseline(members: Member[]): ExpenseDraft {
  if (members.length === 0) return draftInitialState;
  return { ...draftInitialState, ...getDefaultExpenseSplit(members) };
}

// What a save writes: the expense's columns and its split rows. Under a lens
// the amounts are typed in the paid currency and convert once, here.
export function getSaveValues(draft: ExpenseDraft, context: DraftContext) {
  const { members, decimalDigits } = context;
  const { paidByMemberId, splitMethod, paidCurrency } = draft;
  const typedAmount = parseAmountInput(draft.amount);
  const fields = {
    paidByMemberId,
    description: draft.description || null,
    activityId: draft.activity.id,
    date: draft.date,
    splitMethod,
  };

  if (!paidCurrency) {
    return {
      data: {
        ...fields,
        amount: typedAmount,
        paidCurrencyCode: null,
        paidAmount: null,
        rate: null,
      },
      splits: resolveSplitAmounts(
        members,
        splitMethod,
        typedAmount,
        decimalDigits,
        draft,
        paidByMemberId,
      ),
    };
  }

  // No rate yet: validation blocks Save, and the total reads as 0
  const rate = parseRateInput(draft.rateInput);
  const amount = convertToTrip(typedAmount, rate ?? 0, decimalDigits);
  const splits =
    splitMethod === "amounts"
      ? convertSplitAmounts({
          paidRows: resolveSplitAmounts(
            members,
            splitMethod,
            typedAmount,
            paidCurrency.decimalDigits,
            draft,
            paidByMemberId,
          ),
          rate: rate ?? 0,
          convertedTotal: amount,
          paidByMemberId,
          tripDecimals: decimalDigits,
        })
      : resolveSplitAmounts(
          members,
          splitMethod,
          amount,
          decimalDigits,
          draft,
          paidByMemberId,
        );

  return {
    data: {
      ...fields,
      amount,
      paidCurrencyCode: paidCurrency.code,
      paidAmount: typedAmount,
      rate,
    },
    splits,
  };
}

// The save values in one comparable form, so retyping one in another form
// changes nothing
function getResolvedDraft(draft: ExpenseDraft, context: DraftContext) {
  const { data, splits } = getSaveValues(draft, context);

  return {
    ...data,
    rows: splits
      .map((row) => [
        row.memberId,
        row.individualAmount,
        row.shares ?? null,
        row.paidIndividualAmount ?? null,
      ])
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

// A converted total that rounds to 0, or that Number can't hold exactly
function isConvertedTotalInvalid(
  draft: Pick<ExpenseDraft, "amount" | "paidCurrency" | "rateInput">,
  decimalDigits: number,
): boolean {
  const rate = parseRateInput(draft.rateInput);
  if (!draft.paidCurrency || rate === null) return false;
  const total = convertToTrip(
    parseAmountInput(draft.amount),
    rate,
    decimalDigits,
  );
  return total <= 0 || String(Math.floor(total)).length > MAX_INTEGER_DIGITS;
}

// Checks run on what was typed: under a lens, in the paid currency
export function validateExpenseSheet(
  params: Pick<
    ExpenseDraft,
    | "amount"
    | "paidByMemberId"
    | "splitMethod"
    | "selectedMemberIds"
    | "splitAmounts"
    | "splitShares"
    | "paidCurrency"
    | "rateInput"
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
    paidCurrency,
    rateInput,
  } = params;
  const tripDecimals = params.decimalDigits;
  // typed amounts are checked in the currency they're typed in
  const decimalDigits = paidCurrency?.decimalDigits ?? tripDecimals;

  const totalAmount = parseAmountInput(amount);
  const errors: ExpenseSheetErrors = {
    amount: false,
    paidByMemberId: false,
    split: false,
    rate: paidCurrency !== null && parseRateInput(rateInput) === null,
  };

  if (totalAmount <= 0 || isConvertedTotalInvalid(params, tripDecimals)) {
    errors.amount = true;
  }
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
