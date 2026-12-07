import { RATE_MAX_DECIMALS } from "@/domain/currencyLens";
import { RateSource } from "@/types/TExpense";
import { formatAmountInput } from "@/utils/currency";
import { FetchRateResult } from "./fetchRate";

export interface StartingRate {
  rateInput: string;
  rateSource: RateSource;
}

// The rate the draft starts from after a pick (spec, "Where the starting rate comes from")
export function resolveStartingRate(params: {
  date: string;
  now: number;
  fetched: FetchRateResult;
}): StartingRate {
  const { date, now, fetched } = params;
  if (fetched.kind === "ok") {
    return {
      rateInput: formatAmountInput(String(fetched.rate), RATE_MAX_DECIMALS),
      rateSource: { kind: "fetched", date, fetchedAt: now },
    };
  }
  return { rateInput: "", rateSource: { kind: "none" } };
}

// Frankfurter answers a future date with its today, so the cache key caps it too
export function getLookupDate(expenseDate: string, today: string): string {
  return expenseDate < today ? expenseDate : today;
}
