import {
  BottomSheet,
  BottomSheetScrollView,
} from "@/components/sheet-keyboard";
import HistoryList from "@/features/expenseDetail/editHistory/components/HistoryList";
import useEditHistory from "@/features/expenseDetail/editHistory/hooks/useEditHistory";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
import { ReactElement } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface EditHistorySheetProps {
  visible: boolean;
  onClose: () => void;
  expense: Expense;
  members: Member[];
  currency: Currency;
}

type EditHistoryContentProps = Pick<
  EditHistorySheetProps,
  "expense" | "members" | "currency"
>;

// NOTE - the board stops the sheet 72 below the window top (844 - 772); the sheet measures its gap from the safe area
const TOP_GAP_FROM_WINDOW = 72;

// Mounted only while the sheet shows, so each open reads and starts afresh
function EditHistoryContent(props: EditHistoryContentProps) {
  const { expense, members, currency } = props;
  const history = useEditHistory({ expense, members, currency });

  if (!history.isReady) return null;

  return (
    <View className="gap-space-4 px-space-5 pb-space-6">
      <Text className="text-ink-500 text-caption">{history.subtitle}</Text>
      <HistoryList rows={history.rows} />
    </View>
  );
}

export default function EditHistorySheet(
  props: EditHistorySheetProps,
): ReactElement {
  const { visible, onClose, expense, members, currency } = props;
  const insets = useSafeAreaInsets();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Edit history"
      titleSize="title"
      showCloseButton
      closeVariant="done"
      topGap={Math.max(12, TOP_GAP_FROM_WINDOW - insets.top)}
      safeAreaInsets={insets}
    >
      <BottomSheetScrollView>
        <EditHistoryContent
          expense={expense}
          members={members}
          currency={currency}
        />
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
