import { settleUp } from "@/features/balance/helpers/settleUp";

describe("settleUp", () => {
  it("matches the largest debtor with the largest creditor first", () => {
    const nets = [
      { memberId: "y", net: 12_300 },
      { memberId: "m", net: -7_200 },
      { memberId: "l", net: 4_100 },
      { memberId: "t", net: -9_200 },
    ];

    expect(settleUp(nets, 0)).toEqual([
      { fromMemberId: "t", toMemberId: "y", amount: 9_200 },
      { fromMemberId: "m", toMemberId: "l", amount: 4_100 },
      { fromMemberId: "m", toMemberId: "y", amount: 3_100 },
    ]);
  });

  it("gives a tie to the earlier member", () => {
    const nets = [
      { memberId: "y", net: 1_000 },
      { memberId: "m", net: 1_000 },
      { memberId: "l", net: -2_000 },
    ];

    expect(settleUp(nets, 0)).toEqual([
      { fromMemberId: "l", toMemberId: "y", amount: 1_000 },
      { fromMemberId: "l", toMemberId: "m", amount: 1_000 },
    ]);
  });

  it("drops float dust below the currency's smallest unit", () => {
    expect(
      settleUp(
        [
          { memberId: "y", net: 0.0000001 },
          { memberId: "m", net: -0.0000001 },
        ],
        0,
      ),
    ).toEqual([]);
    expect(
      settleUp(
        [
          { memberId: "y", net: 0.004 },
          { memberId: "m", net: -0.004 },
        ],
        2,
      ),
    ).toEqual([]);
  });

  it("returns no transfers for no members", () => {
    expect(settleUp([], 0)).toEqual([]);
  });
});
