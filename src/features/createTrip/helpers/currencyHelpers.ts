import { US_DOLLAR } from "@/domain/currencies";
import { Currency } from "@/types/TCreateTrip";

export function getDefaultCurrency(
  codes: string[],
  options: Currency[],
): Currency {
  for (const code of codes) {
    const currency = options.find((option) => option.code === code);
    if (currency) return currency;
  }
  return US_DOLLAR;
}

export function getRecentCurrencies(
  codes: string[],
  options: Currency[],
  limit: number,
): Currency[] {
  const recent: Currency[] = [];
  for (const code of new Set(codes)) {
    const currency = options.find((option) => option.code === code);
    if (currency) recent.push(currency);
    if (recent.length === limit) break;
  }
  return recent;
}
