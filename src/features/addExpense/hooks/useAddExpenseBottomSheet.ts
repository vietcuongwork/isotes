import { insertExpenseWithSplits } from "@/db/expenses";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { parseAmountInput } from "@/utils/currency";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { useRef, useState } from "react";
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
}

export default function useAddExpenseBottomSheet(
  props: UseAddExpenseBottomSheetProps,
) {
  const { onClose } = props;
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

  // Captured once, at mount, via a lazy initializer — re-evaluating this on
  // every render would flip it true the instant the user types anything in
  // the CURRENT session, showing "picked up where you left off" on a
  // session that never left anything.
  const [isDraftRestored, setIsDraftRestore] = useState<boolean>(() =>
    getIsDraftChanged(
      {
        amount,
        description,
        date,
        activity,
        splitMethod,
        splitAmounts,
        paidByMemberId,
        selectedMemberIds,
        splitShares,
      },
      getAddBaseline(members),
      { members, decimalDigits: currency.decimalDigits },
    ),
  );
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
    if (isSavingRef.current) return;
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

      await insertExpenseWithSplits(
        {
          tripId,
          paidByMemberId,
          amount: totalAmount,
          description: description || null,
          activityId: activity.id,
          date,
          splitMethod,
        },
        splits,
      );
      onClose();
      resetDraft();
      setHasAttemptedSubmit(false);
    } finally {
      isSavingRef.current = false;
    }
  };

  const handleStartOver = () => setStartOverDialogOpen(true);
  const handleCancelStartOver = () => setStartOverDialogOpen(false);
  const handleConfirmStartOver = () => {
    resetDraft();
    setIsDraftRestore(false);
    setStartOverDialogOpen(false);
    setHasAttemptedSubmit(false);
  };

  return {
    today,
    isActivityPickerOpen,
    setActivityPickerOpen,
    handleSubmit,
    amountError: hasAttemptedSubmit && errors.amount,
    isDraftRestored,
    isStartOverDialogOpen,
    handleStartOver,
    handleCancelStartOver,
    handleConfirmStartOver,
  };
}
