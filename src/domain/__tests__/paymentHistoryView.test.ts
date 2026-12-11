import { PaymentHistory } from "@/domain/paymentHistory";
import { getPaymentHistoryView } from "@/domain/paymentHistoryView";
import { Currency } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";
import { TPayment } from "@/types/TPayment";

const JPY: Currency = {
  name: "Japanese Yen",
  code: "JPY",
  symbol: "¥",
  decimalDigits: 0,
};

const member = (id: string, name: string, isOwner = false): Member => ({
  id,
  tripId: "t1",
  name,
  isOwner,
  memberColor: "sand",
  paymentQr: null,
  createdAt: 0,
});

const you = member("y", "You", true);
const tom = member("t", "Tom");
const linh = member("l", "Linh");
const members = [you, tom, linh];
const now = new Date(2026, 11, 9);

const payment = (
  id: string,
  from: string,
  to: string,
  amount: number,
  note: string | null = null,
): TPayment => ({
  id,
  tripId: "t1",
  fromMemberId: from,
  toMemberId: to,
  amount,
  method: "cash",
  note,
  date: "2026-10-09",
  createdAt: 0,
});

const empty: PaymentHistory = {
  entries: [],
  sent: 0,
  got: 0,
  squareOn: null,
  owingAgainSince: null,
};

const view = (history: PaymentHistory) =>
  getPaymentHistoryView({ history, members, currency: JPY, now });

describe("getPaymentHistoryView", () => {
  it("words a payer's row as Paid {payee}, with Paid you for the owner", () => {
    const result = view({
      ...empty,
      entries: [
        {
          payment: payment("p1", "t", "y", 3_000),
          role: "sent",
          afterNet: -8_600,
        },
        {
          payment: payment("p2", "y", "l", 500),
          role: "sent",
          afterNet: 0,
        },
      ],
    });

    expect(result.rows[0]).toMatchObject({
      title: "Paid you",
      amount: "¥3,000",
      meta: "Cash · Oct 9",
      after: "left ¥8,600",
      label: "Paid you ¥3,000, Cash · Oct 9. Edit payment",
    });
    expect(result.rows[0].payer).toBe(tom);
    expect(result.rows[1]).toMatchObject({
      title: "Paid Linh",
      after: "now square",
    });
  });

  it("words a receiver's row as {payer} paid {payee}, with no after line", () => {
    const result = view({
      ...empty,
      entries: [
        { payment: payment("p1", "t", "y", 500), role: "got", afterNet: null },
        { payment: payment("p2", "y", "l", 500), role: "got", afterNet: null },
      ],
    });

    expect(result.rows[0]).toMatchObject({
      title: "Tom paid you",
      after: null,
    });
    expect(result.rows[1].title).toBe("You paid Linh");
  });

  it("adds the note to the meta and words an owed after line", () => {
    const result = view({
      ...empty,
      entries: [
        {
          payment: payment("p1", "t", "y", 500, "Taxi"),
          role: "sent",
          afterNet: 400,
        },
      ],
    });

    expect(result.rows[0].meta).toBe("Cash · Oct 9 · Taxi");
    expect(result.rows[0].after).toBe("then gets back ¥400");
  });

  it("has no see-all link at 3 payments and one at 4", () => {
    const entry = (id: string) => ({
      payment: payment(id, "t", "y", 100),
      role: "sent" as const,
      afterNet: -1,
    });
    const three = view({ ...empty, entries: ["a", "b", "c"].map(entry) });
    const four = view({ ...empty, entries: ["a", "b", "c", "d"].map(entry) });

    expect(three.seeAll).toBeNull();
    expect(three.preview).toHaveLength(3);
    expect(four.seeAll).toBe("See all 4 payments");
    expect(four.preview.map((r) => r.id)).toEqual(["a", "b", "c"]);
    expect(four.rows).toHaveLength(4);
  });

  it("builds the badge with and without its second line", () => {
    const square = view({ ...empty, squareOn: "2026-10-10" });
    const again = view({
      ...empty,
      squareOn: "2026-10-10",
      owingAgainSince: "2026-10-12",
    });

    expect(square.badge).toEqual({ text: "Square on Oct 10", sub: null });
    expect(again.badge).toEqual({
      text: "Square on Oct 10",
      sub: "Owing again since Oct 12",
    });
    expect(view(empty).badge).toBeNull();
  });

  it("writes the sent and got parts only when they are not zero", () => {
    expect(view({ ...empty, sent: 13_600, got: 400 }).sentGot).toBe(
      " · sent ¥13,600 · got ¥400",
    );
    expect(view({ ...empty, sent: 3_000 }).sentGot).toBe(" · sent ¥3,000");
    expect(view({ ...empty, got: 400 }).sentGot).toBe(" · got ¥400");
    expect(view(empty).sentGot).toBe("");
  });
});
