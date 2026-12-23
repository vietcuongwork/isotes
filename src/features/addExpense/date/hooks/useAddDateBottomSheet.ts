import { refreshStartingRate } from "@/features/addExpense/rate/helpers/refreshStartingRate";
import { shouldRefreshOnDateChange } from "@/features/addExpense/rate/helpers/shouldRefreshOnDateChange";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";

// The draft's date for the shared DateSheet; pills and the shown month live there
export default function useAddDateBottomSheet() {
  const selectedDate = useExpenseSheetStore((s) => s.date);
  const onSelectDate = useExpenseSheetStore((s) => s.setDate);
  const isEditing = useExpenseSheetStore((s) => s.editingExpenseId !== null);
  const hasPaidCurrency = useExpenseSheetStore((s) => s.paidCurrency !== null);
  const rateSource = useExpenseSheetStore((s) => s.rateSource);

  const handleSelectDate = (dateId: string) => {
    onSelectDate(dateId);
    if (shouldRefreshOnDateChange({ isEditing, hasPaidCurrency, rateSource })) {
      void refreshStartingRate();
    }
  };

  return { selectedDate, handleSelectDate };
}
