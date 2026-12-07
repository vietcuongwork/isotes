import { Currency } from "@/types/TCreateTrip";
import { formatDisplayAmount } from "@/utils/currency";

// The currency lens: an expense typed in the currency it was paid in, saved in
// the trip currency (ADR 0020).

const RATE_MAX_DECIMALS = 6;
const RATE_SIGNIFICANT_DIGITS = 4;

// Drops float noise past the 15th significant digit (1.005 × 100 is
// 100.49999999999999), so a true half rounds up and a whole share floors to
// itself. At 12 digits a share over 1e9 rounded up past its own floor.
const FLOAT_SIGNIFICANT_DIGITS = 15;
const toPrecise = (value: number) =>
  Number(value.toPrecision(FLOAT_SIGNIFICANT_DIGITS));

// paidAmount × rate in the trip's minor units, float noise dropped
const toTripMinor = (paidAmount: number, rate: number, scale: number) =>
  toPrecise(toPrecise(paidAmount * rate) * scale);

// The paid total in the trip currency, rounded half up to its minor unit.
export function convertToTrip(
  paidAmount: number,
  rate: number,
  tripDecimals: number,
): number {
  const scale = 10 ** tripDecimals;
  return Math.round(toTripMinor(paidAmount, rate, scale)) / scale;
}

// One person's share in the trip currency, floored to its minor unit, so the
// payer's remainder over the rounded total is never negative (ADR 0006).
export function floorToTrip(
  paidAmount: number,
  rate: number,
  tripDecimals: number,
): number {
  const scale = 10 ** tripDecimals;
  return Math.floor(toTripMinor(paidAmount, rate, scale)) / scale;
}

// The rate field's text as a number; null when it can't be saved (empty, 0,
// not a number, or more than 6 decimals).
export function parseRateInput(text: string): number | null {
  const plain = text.replace(/,/g, "");
  const pattern = new RegExp(`^\\d+(\\.\\d{0,${RATE_MAX_DECIMALS}})?$`);
  if (!pattern.test(plain)) return null;
  const rate = Number(plain);
  return rate > 0 ? rate : null;
}

// The trip side of a rate at 4 significant digits, never dropping integer
// digits: 162 → "¥162.0", 0.005912 → "¥0.005912", 25400 → "₫25,400".
export function formatRateValue(rate: number, trip: Currency): string {
  const integerDigits = Math.floor(Math.log10(rate)) + 1;
  const decimals = Math.max(0, RATE_SIGNIFICANT_DIGITS - integerDigits);
  return formatDisplayAmount(rate, trip.symbol, decimals);
}

// "€1 = ¥162.0"
export function formatRate(
  rate: number,
  paid: Currency,
  trip: Currency,
): string {
  return `${paid.symbol}1 = ${formatRateValue(rate, trip)}`;
}
