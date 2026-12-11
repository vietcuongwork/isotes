import { PaymentSheetMode, TransferRow } from "@/types/TPayment";
import { getRecordPaymentView } from "@/domain/getRecordPaymentView";
import { Currency } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";

const JPY: Currency = {
  name: "Japanese Yen",
  code: "JPY",
  symbol: "¥",
  decimalDigits: 0,
};
const EUR: Currency = {
  name: "Euro",
  code: "EUR",
  symbol: "€",
  decimalDigits: 2,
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
const mai = member("m", "Mai");

const transfer = (
  from: Member,
  to: Member,
  sentence: string,
  amount: string,
  amountValue: number,
): TransferRow => ({
  key: `${from.id}-${to.id}`,
  from,
  to,
  sentence,
  amount,
  amountValue,
});

const tomPaysYou = transfer(tom, you, "Tom pays you", "¥9,200", 9_200);

describe("getRecordPaymentView", () => {
  it("names the pair when the payee is you", () => {
    const view = getRecordPaymentView({
      mode: { kind: "route", transfer: tomPaysYou },
      amountInput: "9,200",
      currency: JPY,
    });

    expect([view.pair, view.pairSub]).toEqual([
      "Tom pays you",
      "owes you ¥9,200",
    ]);
  });

  it("names the pair when the payer is you", () => {
    const view = getRecordPaymentView({
      mode: {
        kind: "route",
        transfer: transfer(you, linh, "You pay Linh", "¥9,200", 9_200),
      },
      amountInput: "9,200",
      currency: JPY,
    });

    expect([view.pair, view.pairSub]).toEqual([
      "You pay Linh",
      "you owe ¥9,200",
    ]);
  });

  it("names both people when you're in neither side", () => {
    const view = getRecordPaymentView({
      mode: {
        kind: "route",
        transfer: transfer(tom, mai, "Tom pays Mai", "¥9,200", 9_200),
      },
      amountInput: "9,200",
      currency: JPY,
    });

    expect([view.pair, view.pairSub]).toEqual([
      "Tom pays Mai",
      "owes Mai ¥9,200",
    ]);
  });

  it("prefills the transfer in the input's own format", () => {
    const yen = getRecordPaymentView({
      mode: { kind: "route", transfer: tomPaysYou },
      amountInput: "",
      currency: JPY,
    });
    const euro = getRecordPaymentView({
      mode: {
        kind: "route",
        transfer: transfer(tom, you, "Tom pays you", "€1,234.50", 1_234.5),
      },
      amountInput: "",
      currency: EUR,
    });

    expect(yen.initialAmountInput).toBe("9,200");
    expect(euro.initialAmountInput).toBe("1,234.50");
  });

  it("parses the typed amount and rounds it to the currency", () => {
    const yen = getRecordPaymentView({
      mode: { kind: "route", transfer: tomPaysYou },
      amountInput: "4,100",
      currency: JPY,
    });
    const euro = getRecordPaymentView({
      mode: {
        kind: "route",
        transfer: transfer(tom, you, "Tom pays you", "€20.00", 20),
      },
      amountInput: "12.345",
      currency: EUR,
    });

    expect(yen.amount).toBe(4_100);
    expect(euro.amount).toBe(12.35);
  });

  it("can save a positive amount, not a blank or zero one", () => {
    const canSave = (amountInput: string) =>
      getRecordPaymentView({
        mode: { kind: "route", transfer: tomPaysYou },
        amountInput,
        currency: JPY,
      }).canSave;

    expect(canSave("9,200")).toBe(true);
    expect(canSave("")).toBe(false);
    expect(canSave("0")).toBe(false);
  });
});

describe("getRecordPaymentView, over and result line", () => {
  const view = (t: TransferRow, amountInput: string, currency = JPY) =>
    getRecordPaymentView({
      mode: { kind: "route", transfer: t },
      amountInput,
      currency,
    });
  const youPayLinh = transfer(you, linh, "You pay Linh", "¥9,200", 9_200);
  const tomPaysMai = transfer(tom, mai, "Tom pays Mai", "¥9,200", 9_200);

  it("says how far over the transfer the amount is, and can't save", () => {
    const over = view(tomPaysYou, "10,000");

    expect(over.isOver).toBe(true);
    expect(over.overMessage).toBe("That's ¥800 more than Tom owes you.");
    expect(over.canSave).toBe(false);
    expect(over.result).toBeNull();
  });

  it("words the over message for you as the payer and for two others", () => {
    expect(view(youPayLinh, "10,000").overMessage).toBe(
      "That's ¥800 more than you owe Linh.",
    );
    expect(view(tomPaysMai, "10,000").overMessage).toBe(
      "That's ¥800 more than Tom owes Mai.",
    );
  });

  it("marks the full amount and reads square", () => {
    const full = view(tomPaysYou, "9,200");

    expect([full.isFull, full.isOver, full.overMessage]).toEqual([
      true,
      false,
      null,
    ]);
    expect(full.result).toEqual({
      tone: "square",
      text: "After this, Tom is square with you",
    });
    expect(view(youPayLinh, "9,200").result).toEqual({
      tone: "square",
      text: "After this, you're square with Linh",
    });
  });

  it("reads what's left for a partial amount", () => {
    const partial = view(tomPaysYou, "5,000");

    expect(partial.isFull).toBe(false);
    expect(partial.result).toEqual({
      tone: "get",
      lead: "After this, Tom still owes you",
      amount: "¥4,200",
    });
    expect(view(youPayLinh, "5,000").result).toEqual({
      tone: "get",
      lead: "After this, you still owe Linh",
      amount: "¥4,200",
    });
    expect(view(tomPaysMai, "5,000").result).toEqual({
      tone: "get",
      lead: "After this, Tom still owes Mai",
      amount: "¥4,200",
    });
  });

  it("has no result line for a blank amount", () => {
    const blank = view(tomPaysYou, "");

    expect([blank.isFull, blank.isOver, blank.result]).toEqual([
      false,
      false,
      null,
    ]);
  });

  it("formats euros with cents", () => {
    const tomPaysYouEuro = transfer(tom, you, "Tom pays you", "€20.00", 20);

    expect(view(tomPaysYouEuro, "12.50", EUR).result).toEqual({
      tone: "get",
      lead: "After this, Tom still owes you",
      amount: "€7.50",
    });
    expect(view(tomPaysYouEuro, "20.75", EUR).overMessage).toBe(
      "That's €0.75 more than Tom owes you.",
    );
  });

  it("compares the rounded amounts, so 0.004 of dust is not over", () => {
    const tomPaysYouEuro = transfer(tom, you, "Tom pays you", "€20.00", 20);
    const dust = view(tomPaysYouEuro, "20.004", EUR);

    expect([dust.isOver, dust.isFull, dust.canSave]).toEqual([
      false,
      true,
      true,
    ]);
  });
});

describe("getRecordPaymentView, edit mode", () => {
  const payment = {
    id: "p1",
    tripId: "t1",
    fromMemberId: "t",
    toMemberId: "y",
    amount: 500,
    method: "cash" as const,
    note: null,
    date: "2026-12-09",
    createdAt: new Date(2026, 11, 9).getTime(),
  };
  const mode = (owedWithout: number): PaymentSheetMode => ({
    kind: "edit",
    payment,
    payer: tom,
    payee: you,
    owedWithout,
    afterText: "square",
  });
  const now = new Date(2026, 11, 9);
  const view = (amountInput: string, owedWithout = 500) =>
    getRecordPaymentView({
      mode: mode(owedWithout),
      amountInput,
      currency: JPY,
      now,
    });

  it("words the sheet for an edit", () => {
    const v = view("500");
    expect([v.title, v.primary, v.pair, v.pairSub]).toEqual([
      "Payment",
      "Save changes",
      "Tom paid you",
      "Dec 9 · square after it",
    ]);
    expect(v.caption).toBe("Recorded Dec 9. Balances update when you save.");
    expect(v.result).toBeNull();
  });

  it("is over at the limit plus 1, with the in-total message", () => {
    const v = view("501");
    expect(v.isOver).toBe(true);
    expect(v.canSave).toBe(false);
    expect(v.overMessage).toBe("That's ¥1 more than Tom owes in total.");
  });

  it("Full amount equals owedWithout, and an unchanged amount saves", () => {
    const v = view("500");
    expect([v.fullAmountInput, v.isFull, v.canSave]).toEqual([
      "500",
      true,
      true,
    ]);
  });

  it("owedWithout 0 makes any amount over", () => {
    expect(view("1", 0).isOver).toBe(true);
  });
});

describe("getRecordPaymentView, free mode", () => {
  const mai = member("m", "Mai");
  const mode = (payer: Member, payees: Member[], owedTotal = 3_000) =>
    ({ kind: "free", payer, payees, owedTotal }) as PaymentSheetMode;
  const view = (m: PaymentSheetMode, amountInput: string, payeeId?: string) =>
    getRecordPaymentView({ mode: m, amountInput, currency: JPY, payeeId });

  it("words the sheet for a free payment, payee You by default", () => {
    const v = view(mode(mai, [you, tom]), "3,000");
    expect([v.title, v.primary, v.pair, v.pairSub]).toEqual([
      "Record a payment",
      "Mark as paid",
      "Mai pays you",
      "owes ¥3,000 in total",
    ]);
    expect(v.caption).toBe(
      "isotes doesn’t move money. This records that it happened.",
    );
    expect(v.initialAmountInput).toBe("3,000");
  });

  it("follows the chosen payee", () => {
    expect(view(mode(mai, [you, tom]), "3,000", "t").pair).toBe("Mai pays Tom");
  });

  it("words the owner as payer", () => {
    const v = view(mode(you, [tom, linh], 2_000), "2,000", "l");
    expect([v.pair, v.pairSub]).toEqual([
      "You pay Linh",
      "you owe ¥2,000 in total",
    ]);
    expect(view(mode(you, [tom, linh], 2_000), "2,000").result).toEqual({
      tone: "square",
      text: "After this, you're square",
    });
  });

  it("is over above the total, with the in-total message", () => {
    const v = view(mode(mai, [you]), "3,500");
    expect([v.isOver, v.canSave]).toEqual([true, false]);
    expect(v.overMessage).toBe("That's ¥500 more than Mai owes in total.");
  });

  it("words the result in total terms", () => {
    expect(view(mode(mai, [you]), "3,000").result).toEqual({
      tone: "square",
      text: "After this, Mai is square",
    });
    expect(view(mode(mai, [you]), "1,000").result).toEqual({
      tone: "get",
      lead: "After this, Mai still owes",
      amount: "¥2,000",
    });
    expect(view(mode(you, [tom]), "1,000").result).toEqual({
      tone: "get",
      lead: "After this, you still owe",
      amount: "¥2,000",
    });
  });
});
