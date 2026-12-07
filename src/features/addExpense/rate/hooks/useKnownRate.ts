import { getExchangeRate } from "@/db/exchangeRates";
import { ExchangeRate } from "@/types/TExchangeRate";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { useEffect, useState } from "react";
import { getLookupDate } from "../helpers/resolveStartingRate";

/**
 * The cached rate for the expense's date, the one the Back button restores.
 * A one-shot read: the sheet's content unmounts while hidden, so each open reads again.
 */
export default function useKnownRate(params: {
  paid: string;
  trip: string;
  // the expense's date
  date: string;
}): ExchangeRate | null {
  const { paid, trip, date } = params;

  const [known, setKnown] = useState<ExchangeRate | null>(null);

  useEffect(() => {
    // the sheet can close before the read lands
    let cancelled = false;
    const lookupDate = getLookupDate(date, toDateId(new Date()));
    getExchangeRate({ paid, trip, date: lookupDate }).then((row) => {
      if (!cancelled) setKnown(row);
    });
    return () => {
      cancelled = true;
    };
  }, [paid, trip, date]);

  return known;
}
