import { Currency } from "@/types/TCreateTrip";
import { foldForSearch } from "@/utils/text";

export interface CurrencyLetterGroup {
  letter: string;
  currencies: Currency[];
}

export function groupCurrenciesByLetter(
  options: Currency[],
): CurrencyLetterGroup[] {
  const sorted = [...options].sort((a, b) => a.name.localeCompare(b.name));
  const groups: CurrencyLetterGroup[] = [];
  for (const currency of sorted) {
    const letter = foldForSearch(currency.name[0]).toUpperCase();
    const last = groups.at(-1);
    if (last?.letter === letter) last.currencies.push(currency);
    else groups.push({ letter, currencies: [currency] });
  }
  return groups;
}

export function filterCurrencies(
  options: Currency[],
  query: string,
): Currency[] {
  // Query and fields compare in the same form, so "Kč" and "kc" both find CZK
  const needle = foldForSearch(query);
  return options.filter((option) =>
    [option.name, option.code, option.symbol].some((field) =>
      foldForSearch(field).includes(needle),
    ),
  );
}

export function getPinnedLetter(
  headers: { letter: string; y: number }[],
  scrollY: number,
): string | null {
  let pinned: string | null = null;
  for (const header of headers) {
    if (header.y > scrollY) break;
    pinned = header.letter;
  }
  return pinned;
}
