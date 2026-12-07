import { refreshStartingRate } from "@/features/addExpense/rate/helpers/refreshStartingRate";
import { shouldRefreshOnDateChange } from "@/features/addExpense/rate/helpers/shouldRefreshOnDateChange";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { formatDateLabel } from "@/utils/date";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { useState } from "react";

interface useAddDateBottomSheetProps {
  today: string;
}

export default function useAddDateBottomSheet(
  props: useAddDateBottomSheetProps,
) {
  const { today } = props;

  const selectedDate = useExpenseSheetStore((s) => s.date);
  const onSelectDate = useExpenseSheetStore((s) => s.setDate);
  const isEditing = useExpenseSheetStore((s) => s.editingExpenseId !== null);
  const hasPaidCurrency = useExpenseSheetStore((s) => s.paidCurrency !== null);
  const rateSource = useExpenseSheetStore((s) => s.rateSource);

  const [monthId, setMonthId] = useState(selectedDate);

  const yesterday = toDateId(
    new Date(new Date(today).setDate(new Date(today).getDate() - 1)),
  );
  //NOTE - "Today"/"Yesterday" always offered; a third pill for the current
  // selection only when it's neither of those.
  const pills = [
    { id: today, label: "Today" },
    { id: yesterday, label: "Yesterday" },
  ];
  if (selectedDate !== today && selectedDate !== yesterday) {
    pills.push({ id: selectedDate, label: formatDateLabel(selectedDate) });
  }
  const handleSelectDate = (dateId: string) => {
    onSelectDate(dateId);
    setMonthId(dateId);
    if (shouldRefreshOnDateChange({ isEditing, hasPaidCurrency, rateSource })) {
      void refreshStartingRate();
    }
  };

  return {
    monthId,
    setMonthId,
    pills,
    selectedDate,
    handleSelectDate,
  };
}
