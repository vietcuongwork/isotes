import { RATE_MAX_DECIMALS } from "@/domain/currencyLens";
import { ExchangeRate } from "@/types/TExchangeRate";
import { RateSource } from "@/types/TExpense";
import { formatAmountInput } from "@/utils/currency";
import { FetchRateResult } from "./fetchRate";

export interface StartingRate {
  rateInput: string;
  rateSource: RateSource;
}

// Frankfurter updates today's rate during the day (spec, step 1)
const TODAY_RATE_MAX_AGE_MS = 60 * 60_000;

function toRateInput(rate: number): string {
  return formatAmountInput(String(rate), RATE_MAX_DECIMALS);
}

// A past date's row never expires; today's is fresh under 60 minutes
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

// The rate the draft starts from after a pick (spec, "Where the starting rate
// comes from"): fresh, then newest cached, then the trip's last rate, then none
export function resolveStartingRate(params: {
  now: number;
  today: string;
  // the lookup date (getLookupDate)
  date: string;
  cached: ExchangeRate | null;
  newestCached: ExchangeRate | null;
  tripRate: number | null;
  // null when a fresh cached row made the fetch unneeded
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

// Frankfurter answers a future date with its today, so the cache key caps it too
export function getLookupDate(expenseDate: string, today: string): string {
  return expenseDate < today ? expenseDate : today;
}
