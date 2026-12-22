import {
  BottomSheet,
  BottomSheetScrollView,
} from "@/components/sheet-keyboard";
import { ReactElement } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useAddDateBottomSheet from "@/features/addExpense/date/hooks/useAddDateBottomSheet";
import DateCalendar from "@/components/date/DateCalendar";
import QuickPickPills from "@/components/date/QuickPickPills";

interface AddDateBottomSheetProps {
  visible: boolean;
  today: string;
  onClose: () => void;
}

export default function AddDateBottomSheet(
  props: AddDateBottomSheetProps,
): ReactElement {
  const { visible, today, onClose } = props;

  const safeAreaInsets = useSafeAreaInsets();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Date"
      titleSize="title"
      showCloseButton
      closeVariant="done"
      safeAreaInsets={safeAreaInsets}
    >
      <AddDateContent today={today} />
    </BottomSheet>
  );
}

function AddDateContent(props: { today: string }): ReactElement {
  const { monthId, setMonthId, pills, selectedDate, handleSelectDate } =
    useAddDateBottomSheet({ today: props.today });

  return (
    <>
      <BottomSheetScrollView>
        <View className="gap-space-4 px-space-5 pb-space-5">
          <QuickPickPills
            pills={pills}
            selectedDate={selectedDate}
            onSelect={handleSelectDate}
          />

          <DateCalendar
            calendarMonthId={monthId}
            selectedDateId={selectedDate}
            onSelectDate={handleSelectDate}
            onMonthChange={setMonthId}
          />
        </View>
      </BottomSheetScrollView>
    </>
  );
}
