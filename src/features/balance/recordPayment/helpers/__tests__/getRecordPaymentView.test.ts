import { TransferRow } from "@/features/balance/helpers/getBalanceView";
import { getRecordPaymentView } from "@/features/balance/recordPayment/helpers/getRecordPaymentView";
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
      transfer: tomPaysYou,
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
      transfer: transfer(you, linh, "You pay Linh", "¥9,200", 9_200),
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
      transfer: transfer(tom, mai, "Tom pays Mai", "¥9,200", 9_200),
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
      transfer: tomPaysYou,
      amountInput: "",
      currency: JPY,
    });
    const euro = getRecordPaymentView({
      transfer: transfer(tom, you, "Tom pays you", "€1,234.50", 1_234.5),
      amountInput: "",
      currency: EUR,
    });

    expect(yen.initialAmountInput).toBe("9,200");
    expect(euro.initialAmountInput).toBe("1,234.50");
  });

  it("parses the typed amount and rounds it to the currency", () => {
    const yen = getRecordPaymentView({
      transfer: tomPaysYou,
      amountInput: "4,100",
      currency: JPY,
    });
    const euro = getRecordPaymentView({
      transfer: transfer(tom, you, "Tom pays you", "€20.00", 20),
      amountInput: "12.345",
      currency: EUR,
    });

    expect(yen.amount).toBe(4_100);
    expect(euro.amount).toBe(12.35);
  });

  it("can save a positive amount, not a blank or zero one", () => {
    const canSave = (amountInput: string) =>
      getRecordPaymentView({ transfer: tomPaysYou, amountInput, currency: JPY })
        .canSave;

    expect(canSave("9,200")).toBe(true);
    expect(canSave("")).toBe(false);
    expect(canSave("0")).toBe(false);
  });
});
