import ConfirmDialog from "@/components/ConfirmDialog";
import PrimaryButton from "@/components/PrimaryButton";
import {
  BottomSheet,
  BottomSheetScrollView,
} from "@/components/sheet-keyboard";
import { getExpenseTitle } from "@/domain/expenseTitle";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { Expense } from "@/types/TExpense";
import { ReactElement, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useAddExpenseBottomSheet, {
  EditSaveResult,
  ExpenseSheetHookMode,
} from "../hooks/useAddExpenseBottomSheet";
import ActivityAndDateSection from "./ActivityAndDateSection";
import AmountField from "./amount/AmountField";
import AddDateBottomSheet from "@/features/addExpense/date/components/AddDateBottomSheet";
import PaidInBottomSheet from "@/features/addExpense/currency/components/PaidInBottomSheet";
import ExchangeRateBottomSheet from "@/features/addExpense/rate/components/ExchangeRateBottomSheet";
import { refreshStartingRate } from "@/features/addExpense/rate/helpers/refreshStartingRate";
import DescriptionField from "./description/DescriptionField";
import PaidAndSplitSection from "./PaidAndSplitSection";
import RestoredDraftBanner from "./RestoredDraftBanner";

export type ExpenseSheetMode =
  | { kind: "add" }
  | { kind: "edit"; expense: Expense; onSaved: (expenseId: string) => void };

interface AddExpenseBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  mode: ExpenseSheetMode;
}

export default function AddExpenseBottomSheet(
  props: AddExpenseBottomSheetProps,
): ReactElement {
  const { visible, onClose, mode } = props;

  const endEdit = useExpenseSheetStore((s) => s.endEdit);
  const safeAreaInsets = useSafeAreaInsets();
  // An edit save's result, acted on once the close animation ends, so the
  // closing sheet keeps showing the edited values. why: [[Feat_edit-expense_review]] findings 2, 7
  const settledRef = useRef<EditSaveResult | null>(null);

  const hookMode: ExpenseSheetHookMode =
    mode.kind === "edit"
      ? {
          kind: "edit",
          expense: mode.expense,
          onSettled: (result) => {
            settledRef.current = result;
          },
        }
      : mode;

  const handleAfterClose = () => {
    const settled = settledRef.current;
    if (!settled) return; // a plain close keeps the edit draft
    settledRef.current = null;
    endEdit(); // the saved draft goes, and the parked Add draft comes back
    if (settled.kind === "updated" && mode.kind === "edit") {
      AccessibilityInfo.announceForAccessibility(`${settled.title} updated`);
      mode.onSaved(settled.expenseId);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onAfterClose={handleAfterClose}
      title={mode.kind === "edit" ? "Edit" : "New"}
      titleAccent="expense"
      titleSize="title"
      showCloseButton
      safeAreaInsets={safeAreaInsets}
    >
      <AddExpenseContent onClose={onClose} mode={hookMode} />
    </BottomSheet>
  );
}

// Its own component so per-open state (the restored-draft banner, captured at
// mount; the activity picker) starts fresh on every open: the sheet unmounts
// its children while hidden, but AddExpenseBottomSheet itself stays mounted
function AddExpenseContent(props: {
  onClose: () => void;
  mode: ExpenseSheetHookMode;
}): ReactElement {
  const {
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
  } = useAddExpenseBottomSheet({
    onClose: props.onClose,
    mode: props.mode,
  });

  const [isDateOpen, setDateOpen] = useState(false);
  const [isPaidInOpen, setPaidInOpen] = useState(false);
  const [isRateOpen, setRateOpen] = useState(false);
  // Two modal sheets can't present at once, so a lookup that finds no rate
  // before Paid in has finished closing opens the rate sheet after it
  const rateAfterPaidInRef = useRef(false);
  const isPaidInClosedRef = useRef(true);

  // No Keyboard.dismiss() before opening anything: a tap outside a text input
  // already closes either keyboard, and opening a sheet blurs the field (B10)
  const handleDateFieldPress = () => {
    setActivityPickerOpen(false);
    setDateOpen(true);
  };

  const handleCurrencyPress = () => {
    setActivityPickerOpen(false);
    isPaidInClosedRef.current = false;
    setPaidInOpen(true);
  };

  const handleRatePress = () => {
    setActivityPickerOpen(false);
    setRateOpen(true);
  };

  const handlePaidInAfterClose = () => {
    isPaidInClosedRef.current = true;
    if (!rateAfterPaidInRef.current) return;
    rateAfterPaidInRef.current = false;
    setRateOpen(true);
  };

  // A foreign pick looks its rate up; only "none" opens the empty rate sheet
  const handlePaidInPicked = (foreign: boolean) => {
    rateAfterPaidInRef.current = false;
    if (!foreign) return;
    void refreshStartingRate().then((source) => {
      if (source?.kind !== "none") return;
      if (isPaidInClosedRef.current) setRateOpen(true);
      else rateAfterPaidInRef.current = true;
    });
  };

  return (
    <>
      <BottomSheetScrollView>
        {/*NOTE - position:relative → stacking parent for the picker scrim.
             The scrim + the Activity/Date row are direct siblings here; their
             zIndex is what floats the row (and its popover) above the dim. */}
        <View className="relative">
          {isDraftRestored && (
            <RestoredDraftBanner onStartOver={handleStartOver} />
          )}

          {/* Amount and description */}
          <View className="gap-space-4 px-space-5 pt-space-4">
            <AmountField
              error={amountError}
              onFocus={() => setActivityPickerOpen(false)}
              onCurrencyPress={handleCurrencyPress}
              onRatePress={handleRatePress}
            />
            <DescriptionField />
          </View>

          <ActivityAndDateSection
            isActivityPickerOpen={isActivityPickerOpen}
            onToggleActivityPicker={() => setActivityPickerOpen((v) => !v)}
            onDateFieldPress={handleDateFieldPress}
          />

          {/* Paid by Field */}
          <View className="px-space-5 pt-space-4">
            <PaidAndSplitSection />
          </View>

          <View className="px-space-5 pb-space-5 pt-space-4">
            <PrimaryButton
              label={
                props.mode.kind === "edit" ? "Save changes" : "Save expense"
              }
              onPress={handleSubmit}
              disabled={isSaveDisabled}
            />
          </View>
        </View>
        {isActivityPickerOpen && (
          <Pressable
            onPress={() => setActivityPickerOpen(false)}
            className="absolute inset-0 z-10"
          />
        )}
        {isStartOverDialogOpen && (
          <ConfirmDialog
            title="Start over?"
            body={
              props.mode.kind === "edit"
                ? `This drops your changes and puts back ${getExpenseTitle(props.mode.expense)} as it was saved.`
                : "This clears the amount, description, activity, date, payer and split, back to a blank expense. People you added stay on the trip, since they aren't part of this form."
            }
            cancelLabel="Keep editing"
            actLabel="Start over"
            onCancel={handleCancelStartOver}
            onAct={handleConfirmStartOver}
          />
        )}
      </BottomSheetScrollView>

      {/* Modal sheet: a sibling of the scroll view, not inside its content */}
      <AddDateBottomSheet
        visible={isDateOpen}
        onClose={() => setDateOpen(false)}
        today={today}
      />
      <PaidInBottomSheet
        visible={isPaidInOpen}
        onClose={() => setPaidInOpen(false)}
        onAfterClose={handlePaidInAfterClose}
        onPicked={handlePaidInPicked}
      />
      <ExchangeRateBottomSheet
        visible={isRateOpen}
        onClose={() => setRateOpen(false)}
      />
    </>
  );
}
