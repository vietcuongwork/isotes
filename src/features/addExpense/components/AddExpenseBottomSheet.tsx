import ConfirmDialog from "@/components/ConfirmDialog";
import PrimaryButton from "@/components/PrimaryButton";
import {
  BottomSheet,
  BottomSheetScrollView,
} from "@/components/sheet-keyboard";
import { getExpenseTitle } from "@/domain/expenseTitle";
import { Expense } from "@/types/TExpense";
import { ReactElement, useState } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useAddExpenseBottomSheet from "../hooks/useAddExpenseBottomSheet";
import ActivityAndDateSection from "./ActivityAndDateSection";
import AmountField from "./amount/AmountField";
import AddDateBottomSheet from "@/features/addExpense/date/components/AddDateBottomSheet";
import DescriptionField from "./description/DescriptionField";
import PaidAndSplitSection from "./PaidAndSplitSection";
import RestoredDraftBanner from "./RestoredDraftBanner";

interface AddExpenseBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  // The saved expense being edited; without it the sheet adds a new one
  editing?: Expense;
  onSaved?: (expenseId: string) => void;
}

export default function AddExpenseBottomSheet(
  props: AddExpenseBottomSheetProps,
): ReactElement {
  const { visible, onClose, editing, onSaved } = props;

  const safeAreaInsets = useSafeAreaInsets();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={editing ? "Edit" : "New"}
      titleAccent="expense"
      titleSize="title"
      showCloseButton
      safeAreaInsets={safeAreaInsets}
    >
      <AddExpenseContent
        onClose={onClose}
        editing={editing}
        onSaved={onSaved}
      />
    </BottomSheet>
  );
}

// Its own component so per-open state (the restored-draft banner, captured at
// mount; the activity picker) starts fresh on every open: the sheet unmounts
// its children while hidden, but AddExpenseBottomSheet itself stays mounted
function AddExpenseContent(
  props: Omit<AddExpenseBottomSheetProps, "visible">,
): ReactElement {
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
    editing: props.editing,
    onSaved: props.onSaved,
  });

  const [isDateOpen, setDateOpen] = useState(false);

  // No Keyboard.dismiss() before opening anything: a tap outside a text input
  // already closes either keyboard, and opening a sheet blurs the field (B10)
  const handleDateFieldPress = () => {
    setActivityPickerOpen(false);
    setDateOpen(true);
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
              label={props.editing ? "Save changes" : "Save expense"}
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
              props.editing
                ? `This drops your changes and puts back ${getExpenseTitle(props.editing)} as it was saved.`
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
    </>
  );
}
