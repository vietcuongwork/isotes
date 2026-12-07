import { upsertExchangeRate } from "@/db/exchangeRates";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { RateSource } from "@/types/TExpense";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { fetchRate } from "./fetchRate";
import { getLookupDate, resolveStartingRate } from "./resolveStartingRate";

// Looks up the draft's starting rate and applies it, unless a newer lookup or
// draft replaced this one first. Returns the applied source, or null.
export async function refreshStartingRate(): Promise<RateSource | null> {
  const { paidCurrency, currency, date, beginRateLookup } =
    useExpenseSheetStore.getState();
  if (!paidCurrency) return null;

  const requestId = beginRateLookup();
  const params = {
    paid: paidCurrency.code,
    trip: currency.code,
    date: getLookupDate(date, toDateId(new Date())),
  };
  const fetched = await fetchRate(params);
  const now = Date.now();
  const { rateInput, rateSource } = resolveStartingRate({
    date: params.date,
    now,
    fetched,
  });
  const applied = useExpenseSheetStore
    .getState()
    .applyRate(requestId, rateInput, rateSource);

  // After the apply, so a failed write can't leave the draft loading. A
  // dropped result still caches its row (spec, "Only the newest request applies").
  if (fetched.kind === "ok") {
    await upsertExchangeRate({
      paidCurrencyCode: params.paid,
      tripCurrencyCode: params.trip,
      date: params.date,
      rate: fetched.rate,
      fetchedAt: now,
    });
  }
  return applied ? rateSource : null;
}
