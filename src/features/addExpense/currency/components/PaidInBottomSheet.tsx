import CurrencyPickerBottomSheet, {
  CurrencyPickerSection,
} from "@/components/currency-picker/CurrencyPickerBottomSheet";
import {
  selectLensCurrency,
  useExpenseSheetStore,
} from "@/stores/useExpenseSheetStore";
import { Currency } from "@/types/TCreateTrip";
import { ReactElement } from "react";

interface PaidInBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Runs once the sheet has finished closing. */
  onAfterClose: () => void;
  /** After a new pick; needsRate when it's foreign and no rate is known. */
  onPicked: (needsRate: boolean) => void;
}

/** The amount chip's picker: the currency the expense was paid in. */
export default function PaidInBottomSheet(
  props: PaidInBottomSheetProps,
): ReactElement {
  const { visible, onClose, onAfterClose, onPicked } = props;

  const trip = useExpenseSheetStore((s) => s.currency);
  const lensCode = useExpenseSheetStore((s) => selectLensCurrency(s).code);
  const setPaidCurrency = useExpenseSheetStore((s) => s.setPaidCurrency);

  const sections: CurrencyPickerSection[] = [
    {
      label: "Trip currency",
      rows: [{ currency: trip, caption: `${trip.symbol} · no conversion` }],
    },
  ];

  // A pick of the current currency only closes (the picker closes itself).
  // No rate is known yet for any currency, so a foreign pick starts empty.
  const handleSelect = (currency: Currency) => {
    if (currency.code === lensCode) return;
    const startingRateInput = "";
    setPaidCurrency(currency, startingRateInput);
    onPicked(currency.code !== trip.code && startingRateInput === "");
  };

  return (
    <CurrencyPickerBottomSheet
      visible={visible}
      title="Paid in"
      closeAccessibilityLabel="Close"
      selectedCode={lensCode}
      intro={`Expenses always save in ${trip.code}. Pick what you paid in and the app converts it at the rate you set.`}
      sections={sections}
      excludeCode={trip.code}
      onSelect={handleSelect}
      onClose={onClose}
      onAfterClose={onAfterClose}
    />
  );
}
