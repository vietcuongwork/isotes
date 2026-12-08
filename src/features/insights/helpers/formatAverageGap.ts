import { Currency } from "@/types/TCreateTrip";
import { formatDisplayAmount, roundToDecimals } from "@/utils/currency";

// "€85.00 above average"; equal after rounding to the currency's digits
// reads "right on average", so float dust can't show as €0.00 above
export function formatAverageGap(input: {
  total: number;
  average: number;
  currency: Currency;
}): string {
  const { total, average, currency } = input;
  const digits = currency.decimalDigits;
  const gap = roundToDecimals(
    roundToDecimals(total, digits) - roundToDecimals(average, digits),
    digits,
  );
  if (gap === 0) return "right on average";
  const amount = formatDisplayAmount(Math.abs(gap), currency.symbol, digits);
  return `${amount} ${gap > 0 ? "above" : "below"} average`;
}
