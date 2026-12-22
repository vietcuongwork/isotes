import { RATE_MAX_DECIMALS } from "@/domain/currencyLens";
import { ExchangeRate } from "@/types/TExchangeRate";
import { RateSource } from "@/types/TExpense";
import { formatAmountInput } from "@/utils/currency";
import { FetchRateResult } from "./fetchRate";

interface StartingRate {
  rateInput: string;
  rateSource: RateSource;
}

const TODAY_RATE_MAX_AGE_MS = 60 * 60_000;

function toRateInput(rate: number): string {
  return formatAmountInput(String(rate), RATE_MAX_DECIMALS);
}

export function isCachedRateFresh(params: {
  cached: ExchangeRate | null;
  today: string;
  now: number;
}): boolean {
  const { cached, today, now } = params;
  if (!cached) return false;
  if (cached.date < today) return true;
  return now - cached.fetchedAt < TODAY_RATE_MAX_AGE_MS;
}

export function resolveStartingRate(params: {
  now: number;
  today: string;
  date: string;
  cached: ExchangeRate | null;
  newestCached: ExchangeRate | null;
  tripRate: number | null;
  fetched: FetchRateResult | null;
}): StartingRate {
  const { now, today, date, cached, newestCached, tripRate, fetched } = params;
  if (cached && isCachedRateFresh({ cached, today, now })) {
    return {
      rateInput: toRateInput(cached.rate),
      rateSource: { kind: "fetched", date, fetchedAt: cached.fetchedAt },
    };
  }
  if (fetched?.kind === "ok") {
    return {
      rateInput: toRateInput(fetched.rate),
      rateSource: { kind: "fetched", date, fetchedAt: now },
    };
  }
  if (newestCached) {
    return {
      rateInput: toRateInput(newestCached.rate),
      rateSource: { kind: "cached", date: newestCached.date },
    };
  }
  if (tripRate !== null) {
    return { rateInput: toRateInput(tripRate), rateSource: { kind: "trip" } };
  }
  return { rateInput: "", rateSource: { kind: "none" } };
}

export function getLookupDate(expenseDate: string, today: string): string {
  return expenseDate < today ? expenseDate : today;
}
