import { clearsTrip } from "@/features/balance/recordPayment/helpers/clearsTrip";

// You +13,400, Tom −4,200, Linh −9,200 (yen, no decimals)
const nets = [
  { memberId: "you", net: 13_400 },
  { memberId: "tom", net: -4_200 },
  { memberId: "linh", net: -9_200 },
];

describe("clearsTrip", () => {
  it("is true when the payment settles the last open transfer", () => {
    const lastTwo = [
      { memberId: "you", net: 9_200 },
      { memberId: "tom", net: 0 },
      { memberId: "linh", net: -9_200 },
    ];
    expect(
      clearsTrip({
        nets: lastTwo,
        payment: { fromMemberId: "linh", toMemberId: "you", amount: 9_200 },
        decimalDigits: 0,
      }),
    ).toBe(true);
  });

  it("is false when someone still owes after the payment", () => {
    expect(
      clearsTrip({
        nets,
        payment: { fromMemberId: "linh", toMemberId: "you", amount: 9_200 },
        decimalDigits: 0,
      }),
    ).toBe(false);
  });

  it("is false for a partial payment of the last transfer", () => {
    const lastTwo = [
      { memberId: "you", net: 9_200 },
      { memberId: "linh", net: -9_200 },
    ];
    expect(
      clearsTrip({
        nets: lastTwo,
        payment: { fromMemberId: "linh", toMemberId: "you", amount: 5_000 },
        decimalDigits: 0,
      }),
    ).toBe(false);
  });

  it("is false when the trip was already square", () => {
    const square = [
      { memberId: "you", net: 0 },
      { memberId: "linh", net: 0 },
    ];
    expect(
      clearsTrip({
        nets: square,
        payment: { fromMemberId: "linh", toMemberId: "you", amount: 0 },
        decimalDigits: 0,
      }),
    ).toBe(false);
  });

  it("is false when the nets before were only euro dust", () => {
    const dust = [
      { memberId: "you", net: 0.004 },
      { memberId: "linh", net: -0.004 },
    ];
    expect(
      clearsTrip({
        nets: dust,
        payment: { fromMemberId: "linh", toMemberId: "you", amount: 0 },
        decimalDigits: 2,
      }),
    ).toBe(false);
  });

  it("is true when the payment leaves only euro dust behind", () => {
    const thirds = [
      { memberId: "you", net: 20.003 },
      { memberId: "linh", net: -20.003 },
    ];
    expect(
      clearsTrip({
        nets: thirds,
        payment: { fromMemberId: "linh", toMemberId: "you", amount: 20 },
        decimalDigits: 2,
      }),
    ).toBe(true);
  });
});
