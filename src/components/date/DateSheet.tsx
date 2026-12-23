import DateCalendar from "@/components/date/DateCalendar";
import QuickPickPills from "@/components/date/QuickPickPills";
import {
  BottomSheet,
  BottomSheetScrollView,
} from "@/components/sheet-keyboard";
import { formatDateLabel } from "@/utils/date";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { ReactElement, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface DateSheetProps {
  visible: boolean;
  date: string;
  onSelect: (dateId: string) => void;
  onClose: () => void;
}

// Its own component so the shown month resets to the selected date on every
// open: the sheet unmounts its children while hidden
function DateContent(props: {
  date: string;
  onSelect: (dateId: string) => void;
}): ReactElement {
  const { date, onSelect } = props;
  const [monthId, setMonthId] = useState(date);

  const now = new Date();
  const today = toDateId(now);
  const yesterday = toDateId(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
  );
  // Today and Yesterday always; a third pill for a selection that is neither
  const pills = [
    { id: today, label: "Today" },
    { id: yesterday, label: "Yesterday" },
  ];
  if (date !== today && date !== yesterday) {
    pills.push({ id: date, label: formatDateLabel(date) });
  }

  const handleSelect = (dateId: string) => {
    onSelect(dateId);
    setMonthId(dateId);
  };

  return (
    // Dynamic mode sizes the sheet from this scroll view's content
    <BottomSheetScrollView>
      <View className="gap-space-4 px-space-5 pb-space-5">
        <QuickPickPills
          pills={pills}
          selectedDate={date}
          onSelect={handleSelect}
        />
        <DateCalendar
          calendarMonthId={monthId}
          selectedDateId={date}
          onSelectDate={handleSelect}
          onMonthChange={setMonthId}
        />
      </View>
    </BottomSheetScrollView>
  );
}

// Child date sheet for Add expense and Record payment; any date allowed. The
// opener owns the date: Add expense passes a store-backed onSelect
export default function DateSheet(props: DateSheetProps): ReactElement {
  const { visible, date, onSelect, onClose } = props;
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
      <DateContent date={date} onSelect={onSelect} />
    </BottomSheet>
  );
}
