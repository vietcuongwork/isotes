import * as fc from "fast-check";

import { MemberNet } from "@/domain/tripBalance";
import { settleUp } from "@/features/balance/helpers/settleUp";

// 1–8 members whose nets sum to zero in minor units: random integers, with the
// last one set to minus the sum of the others
const input = fc
  .record({
    decimalDigits: fc.constantFrom(0, 2),
    others: fc.array(fc.integer({ min: -1_000_000, max: 1_000_000 }), {
      minLength: 0,
      maxLength: 7,
    }),
  })
  .map(({ decimalDigits, others }) => {
    const scale = 10 ** decimalDigits;
    const minors = [...others, 0 - others.reduce((sum, n) => sum + n, 0)];
    const nets: MemberNet[] = minors.map((minor, i) => ({
      memberId: `m${i}`,
      net: minor / scale,
    }));
    return { nets, minors, decimalDigits, scale };
  });

describe("settleUp properties", () => {
  it("leaves each member's received minus sent equal to their net", () => {
    fc.assert(
      fc.property(input, ({ nets, minors, decimalDigits, scale }) => {
        const transfers = settleUp(nets, decimalDigits);
        nets.forEach(({ memberId }, i) => {
          const received = transfers
            .filter((t) => t.toMemberId === memberId)
            .reduce((sum, t) => sum + Math.round(t.amount * scale), 0);
          const sent = transfers
            .filter((t) => t.fromMemberId === memberId)
            .reduce((sum, t) => sum + Math.round(t.amount * scale), 0);
          expect(received - sent).toBe(minors[i]);
        });
      }),
    );
  });

  it("uses at most one transfer fewer than the members with a nonzero net", () => {
    fc.assert(
      fc.property(input, ({ nets, minors, decimalDigits }) => {
        const nonzero = minors.filter((m) => m !== 0).length;
        expect(settleUp(nets, decimalDigits).length).toBeLessThanOrEqual(
          Math.max(nonzero - 1, 0),
        );
      }),
    );
  });

  it("never sends money to the sender and never sends zero", () => {
    fc.assert(
      fc.property(input, ({ nets, decimalDigits }) => {
        for (const t of settleUp(nets, decimalDigits)) {
          expect(t.fromMemberId).not.toBe(t.toMemberId);
          expect(t.amount).toBeGreaterThan(0);
        }
      }),
    );
  });

  it("gives the same transfers for the same input", () => {
    fc.assert(
      fc.property(input, ({ nets, decimalDigits }) => {
        expect(settleUp(nets, decimalDigits)).toEqual(
          settleUp(nets, decimalDigits),
        );
      }),
    );
  });
});
