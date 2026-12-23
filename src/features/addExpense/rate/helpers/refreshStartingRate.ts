import {
  getExchangeRate,
  getNewestExchangeRate,
  upsertExchangeRate,
} from "@/db/exchangeRates";
import { getTripPaidCurrencies } from "@/domain/currencyLens";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { ExchangeRate } from "@/types/TExchangeRate";
import { Expense, RateSource } from "@/types/TExpense";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { fetchRate, FetchRateResult } from "./fetchRate";
import {
  getLookupDate,
  isCachedRateFresh,
  resolveStartingRate,
} from "./resolveStartingRate";

type Pair = { paid: string; trip: string };

interface Fallbacks {
  newestCached: ExchangeRate | null;
  tripRate: number | null;
}

const NO_FALLBACKS: Fallbacks = { newestCached: null, tripRate: null };

async function readFallbacks(
  pair: Pair,
  expenses: Expense[],
): Promise<Fallbacks> {
  const newestCached = await getNewestExchangeRate(pair);
  const used = getTripPaidCurrencies(expenses).find(
    (u) => u.currency.code === pair.paid,
  );
  return { newestCached, tripRate: used?.rate ?? null };
}

export async function refreshStartingRate(): Promise<RateSource | null> {
  const { paidCurrency, currency, date, expenses, beginRateLookup } =
    useExpenseSheetStore.getState();
  if (!paidCurrency) return null;

  const requestId = beginRateLookup();
  const today = toDateId(new Date());
  const pair = { paid: paidCurrency.code, trip: currency.code };
  const lookupDate = getLookupDate(date, today);

  const cached = await getExchangeRate({ ...pair, date: lookupDate });
  const fresh = isCachedRateFresh({ cached, today, now: Date.now() });
  const fetched: FetchRateResult | null = fresh
    ? null
    : await fetchRate({ ...pair, date: lookupDate });
  const now = Date.now();
  const fallbacks =
    fetched?.kind === "failed"
      ? await readFallbacks(pair, expenses)
      : NO_FALLBACKS;

  const { rateInput, rateSource } = resolveStartingRate({
    now,
    today,
    date: lookupDate,
    cached,
    ...fallbacks,
    fetched,
  });
  const applied = useExpenseSheetStore
    .getState()
    .applyRate(requestId, rateInput, rateSource);

  if (fetched?.kind === "ok") {
    await upsertExchangeRate({
      paidCurrencyCode: pair.paid,
      tripCurrencyCode: pair.trip,
      date: lookupDate,
      rate: fetched.rate,
      fetchedAt: now,
    });
  }
  return applied ? rateSource : null;
}
