import CurrencyPickerBottomSheet, {
  CurrencyPickerSection,
} from "@/components/currency-picker/CurrencyPickerBottomSheet";
import {
  formatRate,
  getTripPaidCurrencies,
  RATE_MAX_DECIMALS,
} from "@/domain/currencyLens";
import {
  selectLensCurrency,
  useExpenseSheetStore,
} from "@/stores/useExpenseSheetStore";
import { Currency } from "@/types/TCreateTrip";
import { formatAmountInput } from "@/utils/currency";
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
  const expenses = useExpenseSheetStore((s) => s.expenses);

  // Every saved expense on the trip counts, the one being edited included
  const used = getTripPaidCurrencies(expenses);

  const tripCaption = `${trip.symbol} · no conversion`;
  // Search results and A to Z: the trip currency keeps its caption (A to Z
  // leaves it out), others show their symbol
  const getCaption = (currency: Currency) =>
    currency.code === trip.code ? tripCaption : currency.symbol;

  const sections: CurrencyPickerSection[] = [
    {
      label: "Trip currency",
      rows: [{ currency: trip, caption: tripCaption }],
    },
  ];
  if (used.length > 0) {
    sections.push({
      label: "Used on this trip",
      rows: used.map(({ currency, rate }) => ({
        currency,
        caption: `${formatRate(rate, currency, trip)} · last used`,
      })),
    });
  }

  // A pick of the current currency only closes (the picker closes itself).
  // A foreign pick starts from the trip's last rate for it, else empty.
  const handleSelect = (currency: Currency) => {
    if (currency.code === lensCode) return;
    const lastRate = used.find((u) => u.currency.code === currency.code)?.rate;
    const startingRateInput =
      lastRate === undefined
        ? ""
        : formatAmountInput(String(lastRate), RATE_MAX_DECIMALS);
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
      getCaption={getCaption}
      excludeCode={trip.code}
      onSelect={handleSelect}
      onClose={onClose}
      onAfterClose={onAfterClose}
    />
  );
}
