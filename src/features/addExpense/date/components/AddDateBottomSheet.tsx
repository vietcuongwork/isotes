import DateSheet from "@/components/date/DateSheet";
import useAddDateBottomSheet from "@/features/addExpense/date/hooks/useAddDateBottomSheet";
import { ReactElement } from "react";

interface AddDateBottomSheetProps {
  visible: boolean;
  onClose: () => void;
}

// The shared date sheet wired to the expense draft and its rate refresh
export default function AddDateBottomSheet(
  props: AddDateBottomSheetProps,
): ReactElement {
  const { visible, onClose } = props;
  const { selectedDate, handleSelectDate } = useAddDateBottomSheet();

  return (
    <DateSheet
      visible={visible}
      date={selectedDate}
      onSelect={handleSelectDate}
      onClose={onClose}
    />
  );
}
