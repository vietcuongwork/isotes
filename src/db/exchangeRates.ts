import { and, desc, eq } from "drizzle-orm";

import { transformExchangeRateRow } from "@/domain/transforms";
import { ExchangeRate } from "@/types/TExchangeRate";
import { db } from "./client";
import { exchangeRates, NewExchangeRate } from "./schema";

type Pair = { paid: string; trip: string };

function pairIs({ paid, trip }: Pair) {
  return and(
    eq(exchangeRates.paidCurrencyCode, paid),
    eq(exchangeRates.tripCurrencyCode, trip),
  );
}

// Each 200 response writes or replaces its pair and date's row
export async function upsertExchangeRate(row: NewExchangeRate) {
  await db
    .insert(exchangeRates)
    .values(row)
    .onConflictDoUpdate({
      target: [
        exchangeRates.paidCurrencyCode,
        exchangeRates.tripCurrencyCode,
        exchangeRates.date,
      ],
      set: { rate: row.rate, fetchedAt: row.fetchedAt },
    });
}

export async function getExchangeRate(
  params: Pair & { date: string },
): Promise<ExchangeRate | null> {
  const [row] = await db
    .select()
    .from(exchangeRates)
    .where(and(pairIs(params), eq(exchangeRates.date, params.date)))
    .limit(1);
  return row ? transformExchangeRateRow(row) : null;
}

// The pair's latest date, the offline fallback (spec, step 2)
export async function getNewestExchangeRate(
  params: Pair,
): Promise<ExchangeRate | null> {
  const [row] = await db
    .select()
    .from(exchangeRates)
    .where(pairIs(params))
    .orderBy(desc(exchangeRates.date))
    .limit(1);
  return row ? transformExchangeRateRow(row) : null;
}
