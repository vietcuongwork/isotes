import {
  insertExpenseWithSplits,
  updateExpenseWithSplits,
} from "@/db/expenses";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { parseAmountInput } from "@/utils/currency";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { useMemo, useRef, useState } from "react";
import { getDraftFromExpense } from "@/domain/expenseDraft";
import { getExpenseTitle } from "@/domain/expenseTitle";
import { AccessibilityInfo } from "react-native";
import { Expense } from "@/types/TExpense";
import { resolveSplitAmounts } from "@/features/addExpense/split/helpers/splitHelpers";
import {
  getAddBaseline,
  getIsDraftChanged,
  validateExpenseSheet,
} from "@/features/addExpense/helpers/expenseSheetHelpers";

const today = toDateId(new Date());

interface UseAddExpenseBottomSheetProps {
  // Closes the sheet (the opener's visible state) after a successful save
  onClose: () => void;
  // The saved expense being edited; without it the sheet adds a new one
  editing?: Expense;
  // Called with the id after an edit is saved
  onSaved?: (expenseId: string) => void;
}

export default function useAddExpenseBottomSheet(
  props: UseAddExpenseBottomSheetProps,
) {
  const { onClose, editing, onSaved } = props;
  const [isActivityPickerOpen, setActivityPickerOpen] =
    useState<boolean>(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState<boolean>(false);

  const members = useExpenseSheetStore((s) => s.members);
  const paidByMemberId = useExpenseSheetStore((s) => s.paidByMemberId);

  const amount = useExpenseSheetStore((s) => s.amount);
  const description = useExpenseSheetStore((s) => s.description);
  const date = useExpenseSheetStore((s) => s.date);
  const activity = useExpenseSheetStore((s) => s.activity);
  const splitMethod = useExpenseSheetStore((s) => s.splitMethod);
  const selectedMemberIds = useExpenseSheetStore((s) => s.selectedMemberIds);
  const splitAmounts = useExpenseSheetStore((s) => s.splitAmounts);
  const splitShares = useExpenseSheetStore((s) => s.splitShares);
  const currency = useExpenseSheetStore((s) => s.currency);
  const resetDraft = useExpenseSheetStore((s) => s.resetDraft);
  const setDraft = useExpenseSheetStore((s) => s.setDraft);
  const endEdit = useExpenseSheetStore((s) => s.endEdit);

  const draft = {
    amount,
    description,
    date,
    activity,
    splitMethod,
    splitAmounts,
    paidByMemberId,
    selectedMemberIds,
    splitShares,
  };

  // Editing only: the saved expense as a draft
  const baseline = useMemo(
    () => editing && getDraftFromExpense(editing, currency.decimalDigits),
    [editing, currency.decimalDigits],
  );
  // Changed from the saved expense, or from the empty draft when adding
  const isDraftChanged = getIsDraftChanged(
    draft,
    baseline ?? getAddBaseline(members),
    { members, decimalDigits: currency.decimalDigits },
  );
  // Nothing to save while an edit resolves to the saved expense
  const isSaveDisabled = !!editing && !isDraftChanged;

  // Captured once, at mount — following isDraftChanged on every render would
  // flip it true the instant the user types anything in the CURRENT session,
  // showing "picked up where you left off" on a session that never left anything.
  const [isDraftRestored, setIsDraftRestore] = useState(isDraftChanged);
  const [isStartOverDialogOpen, setStartOverDialogOpen] = useState(false);

  const errors = validateExpenseSheet({
    amount,
    paidByMemberId,
    splitMethod,
    members,
    selectedMemberIds,
    splitAmounts,
    splitShares,
    decimalDigits: currency.decimalDigits,
  });

  // A second tap while the insert is pending would save the expense twice
  const isSavingRef = useRef(false);

  const handleSubmit = async () => {
    if (isSavingRef.current || isSaveDisabled) return;
    setHasAttemptedSubmit(true);
    if (Object.values(errors).some(Boolean)) return;

    const tripId = members[0]?.tripId;
    if (!tripId) return;

    isSavingRef.current = true;
    try {
      const totalAmount = parseAmountInput(amount);
      const splits = resolveSplitAmounts(
        members,
        splitMethod,
        totalAmount,
        currency.decimalDigits,
        { selectedMemberIds, splitAmounts, splitShares },
        paidByMemberId,
      );

      const data = {
        paidByMemberId,
        amount: totalAmount,
        description: description || null,
        activityId: activity.id,
        date,
        splitMethod,
      };

      if (editing) {
        await updateExpenseWithSplits(editing.id, data, splits);
        AccessibilityInfo.announceForAccessibility(
          `${getExpenseTitle({ description, activity })} updated`,
        );
        onClose();
        endEdit(); // the saved draft goes, and the parked Add draft comes back
        onSaved?.(editing.id);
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
    amountError: hasAttemptedSubmit && errors.amount,
    isDraftRestored,
    isStartOverDialogOpen,
    handleStartOver,
    handleCancelStartOver,
    handleConfirmStartOver,
  };
}
