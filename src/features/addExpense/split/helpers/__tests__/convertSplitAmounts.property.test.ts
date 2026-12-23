import * as fc from "fast-check";

import { convertToTrip, floorToTrip } from "@/domain/currencyLens";
import { convertSplitAmounts } from "@/features/addExpense/split/helpers/splitHelpers";

const lensSplit = fc
  .record({
    paidMinors: fc.array(fc.integer({ min: 0, max: 1_000_000 }), {
      minLength: 1,
      maxLength: 6,
    }),
    paidDecimals: fc.constantFrom(0, 2),
    rateMicros: fc.integer({ min: 1, max: 99_999_000_000 }),
    tripDecimals: fc.constantFrom(0, 2),
  })
  .chain((base) =>
    fc.record({
      base: fc.constant(base),
      payerIndex: fc.integer({ min: 0, max: base.paidMinors.length - 1 }),
    }),
  );

describe("convertSplitAmounts", () => {
  it("rows sum to the converted total, and the payer's remainder is ≥ 0", () => {
    fc.assert(
      fc.property(lensSplit, ({ base, payerIndex }) => {
        const { paidMinors, paidDecimals, rateMicros, tripDecimals } = base;
        const paidScale = 10 ** paidDecimals;
        const tripScale = 10 ** tripDecimals;
        const rate = rateMicros / 1_000_000;
        const paidRows = paidMinors.map((minor, i) => ({
          memberId: `m${i}`,
          individualAmount: minor / paidScale,
          shares: null,
        }));
        const paidTotal =
          paidMinors.reduce((sum, minor) => sum + minor, 0) / paidScale;
        const convertedTotal = convertToTrip(paidTotal, rate, tripDecimals);

        const rows = convertSplitAmounts({
          paidRows,
          rate,
          convertedTotal,
          paidByMemberId: `m${payerIndex}`,
          tripDecimals,
        });

        const minors = rows.map((r) => r.individualAmount * tripScale);
        const isWhole = (m: number) =>
          Math.abs(m - Math.round(m)) <= Math.max(1e-6, Math.abs(m) * 1e-12);
        expect(minors.every(isWhole)).toBe(true);
        expect(minors.reduce((s, m) => s + Math.round(m), 0)).toBe(
          Math.round(convertedTotal * tripScale),
        );
        rows.forEach((row, i) => {
          expect(row.paidIndividualAmount).toBe(paidRows[i].individualAmount);
        });
        expect(rows[payerIndex].individualAmount).toBeGreaterThanOrEqual(
          floorToTrip(
            paidRows[payerIndex].individualAmount,
            rate,
            tripDecimals,
          ),
        );
      }),
    );
  });
});
