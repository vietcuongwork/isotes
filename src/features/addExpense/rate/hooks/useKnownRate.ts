import { getExchangeRate } from "@/db/exchangeRates";
import { ExchangeRate } from "@/types/TExchangeRate";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { useEffect, useState } from "react";
import { getLookupDate } from "../helpers/resolveStartingRate";

export default function useKnownRate(params: {
  paid: string;
  trip: string;
  date: string;
}): ExchangeRate | null {
  const { paid, trip, date } = params;

  const [known, setKnown] = useState<ExchangeRate | null>(null);

  useEffect(() => {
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
