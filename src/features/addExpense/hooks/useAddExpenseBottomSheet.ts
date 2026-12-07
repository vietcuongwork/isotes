import {
  insertExpenseWithSplits,
  updateExpenseWithSplits,
} from "@/db/expenses";
import { pickDraft, useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { useShallow } from "zustand/shallow";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { useMemo, useRef, useState } from "react";
import { getDraftFromExpense } from "@/domain/expenseDraft";
import { getExpenseTitle } from "@/domain/expenseTitle";
import { Expense } from "@/types/TExpense";
import {
  getAddBaseline,
  getIsDraftChanged,
  getSaveValues,
  validateExpenseSheet,
} from "@/features/addExpense/helpers/expenseSheetHelpers";

const today = toDateId(new Date());

// Which message the amount's error line shows
export type AmountError = "amount" | "rate" | "loading" | null;

// What an edit save came to. The sheet acts on it once it has finished closing
export type EditSaveResult =
  { kind: "updated"; expenseId: string; title: string } | { kind: "not-found" };

export type ExpenseSheetHookMode =
  | { kind: "add" }
  | {
      kind: "edit";
      expense: Expense;
      onSettled: (result: EditSaveResult) => void;
    };

interface UseAddExpenseBottomSheetProps {
  // Closes the sheet (the opener's visible state) after a save
  onClose: () => void;
  mode: ExpenseSheetHookMode;
}

export default function useAddExpenseBottomSheet(
  props: UseAddExpenseBottomSheetProps,
) {
  const { onClose, mode } = props;
  const editing = mode.kind === "edit" ? mode.expense : undefined;
  const [isActivityPickerOpen, setActivityPickerOpen] =
    useState<boolean>(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState<boolean>(false);

  const members = useExpenseSheetStore((s) => s.members);
  const currency = useExpenseSheetStore((s) => s.currency);
  const resetDraft = useExpenseSheetStore((s) => s.resetDraft);
  const setDraft = useExpenseSheetStore((s) => s.setDraft);
  // useShallow keeps the last object while all eleven values are the same; without it,
  // the new object pickDraft returns on every call loops the render (zustand v5)
  const draft = useExpenseSheetStore(useShallow(pickDraft));
  const { description, activity } = draft;
  const context = { members, decimalDigits: currency.decimalDigits };

  // Editing only: the saved expense as a draft
  const baseline = useMemo(
    () => editing && getDraftFromExpense(editing, currency.decimalDigits),
    [editing, currency.decimalDigits],
  );
  // Changed from the saved expense, or from the empty draft when adding
  const isDraftChanged = getIsDraftChanged(
    draft,
    baseline ?? getAddBaseline(members),
    context,
  );
  // Nothing to save while an edit resolves to the saved expense
  const isSaveDisabled = !!editing && !isDraftChanged;

  // Captured once, at mount — following isDraftChanged on every render would
  // flip it true the instant the user types anything in the CURRENT session,
  // showing "picked up where you left off" on a session that never left anything.
  const [isDraftRestored, setIsDraftRestore] = useState(isDraftChanged);
  const [isStartOverDialogOpen, setStartOverDialogOpen] = useState(false);

  const errors = validateExpenseSheet({ ...draft, ...context });
  // Save waits for the lookup, even over a rate already in the field (spec, "While the fetch runs")
  const isRateLoading = draft.rateSource.kind === "loading";
  const amountError: AmountError = !hasAttemptedSubmit
    ? null
    : isRateLoading
      ? "loading"
      : errors.rate
        ? "rate"
        : errors.amount
          ? "amount"
          : null;

  // A second tap while the insert is pending would save the expense twice
  const isSavingRef = useRef(false);

  const handleSubmit = async () => {
    if (isSavingRef.current || isSaveDisabled) return;
    setHasAttemptedSubmit(true);
    if (isRateLoading || Object.values(errors).some(Boolean)) return;

    const tripId = members[0]?.tripId;
    if (!tripId) return;

    isSavingRef.current = true;
    try {
      // Under a lens the amounts convert to the trip currency here, once
      const { data, splits } = getSaveValues(draft, context);

      if (mode.kind === "edit") {
        const result = await updateExpenseWithSplits(
          mode.expense.id,
          data,
          splits,
        );
        // Reported before closing, so the sheet holds it when its close finishes
        mode.onSettled(
          result.kind === "updated"
            ? {
                kind: "updated",
                expenseId: mode.expense.id,
                title: getExpenseTitle({ description, activity }),
              }
            : result,
        );
        onClose();
      } else {
        await insertExpenseWithSplits({ tripId, ...data }, splits);
        onClose();
        resetDraft();
      }
      setHasAttemptedSubmit(false);
    } finally {
      isSavingRef.current = false;
    }
  };

  const handleStartOver = () => setStartOverDialogOpen(true);
  const handleCancelStartOver = () => setStartOverDialogOpen(false);
  const handleConfirmStartOver = () => {
    if (baseline) setDraft(baseline);
    else resetDraft();
    setIsDraftRestore(false);
    setStartOverDialogOpen(false);
    setHasAttemptedSubmit(false);
  };

  return {
    today,
    isActivityPickerOpen,
    setActivityPickerOpen,
    handleSubmit,
    isSaveDisabled,
    amountError,
    isDraftRestored,
    isStartOverDialogOpen,
    handleStartOver,
    handleCancelStartOver,
    handleConfirmStartOver,
  };
}
