import { Currency } from "@/types/TCreateTrip";
import { Expense } from "@/types/TExpense";
import { formatDisplayAmount } from "@/utils/currency";

export const RATE_MAX_DECIMALS = 6;
const RATE_SIGNIFICANT_DIGITS = 4;

const FLOAT_SIGNIFICANT_DIGITS = 15;
const toPrecise = (value: number) =>
  Number(value.toPrecision(FLOAT_SIGNIFICANT_DIGITS));

const toTripMinor = (paidAmount: number, rate: number, scale: number) =>
  toPrecise(toPrecise(paidAmount * rate) * scale);

export function convertToTrip(
  paidAmount: number,
  rate: number,
  tripDecimals: number,
): number {
  const scale = 10 ** tripDecimals;
  return Math.round(toTripMinor(paidAmount, rate, scale)) / scale;
}

export function floorToTrip(
  paidAmount: number,
  rate: number,
  tripDecimals: number,
): number {
  const scale = 10 ** tripDecimals;
  return Math.floor(toTripMinor(paidAmount, rate, scale)) / scale;
}

export function parseRateInput(text: string): number | null {
  const plain = text.replace(/,/g, "");
  const pattern = new RegExp(`^\\d+(\\.\\d{0,${RATE_MAX_DECIMALS}})?$`);
  if (!pattern.test(plain)) return null;
  const rate = Number(plain);
  return rate > 0 ? rate : null;
}

export function formatRateValue(rate: number, trip: Currency): string {
  const integerDigits = Math.floor(Math.log10(rate)) + 1;
  const decimals = Math.max(0, RATE_SIGNIFICANT_DIGITS - integerDigits);
  return formatDisplayAmount(rate, trip.symbol, decimals);
}

export function formatRate(
  rate: number,
  paid: Currency,
  trip: Currency,
): string {
  return `${paid.symbol}1 = ${formatRateValue(rate, trip)}`;
}

interface TripPaidCurrency {
  currency: Currency;
  rate: number;
}

export function getTripPaidCurrencies(expenses: Expense[]): TripPaidCurrency[] {
  const newestFirst = [...expenses].sort((a, b) => b.createdAt - a.createdAt);
  const byCode = new Map<string, TripPaidCurrency>();
  for (const { paid } of newestFirst) {
    if (paid && !byCode.has(paid.currency.code)) {
      byCode.set(paid.currency.code, {
        currency: paid.currency,
        rate: paid.rate,
      });
    }
  }
  return [...byCode.values()];
}
