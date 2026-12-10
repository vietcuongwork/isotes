import { formatPaymentToast } from "@/features/balance/helpers/formatPaymentToast";
import { Currency } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";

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
const mai = member("m", "Mai");

describe("formatPaymentToast", () => {
  it("names the owner as you when they're paid", () => {
    expect(
      formatPaymentToast({ from: tom, to: you, amount: 9200, currency: JPY }),
    ).toBe("Tom paid you ¥9,200");
  });

  it("starts with You when the owner paid", () => {
    expect(
      formatPaymentToast({ from: you, to: linh, amount: 4100, currency: JPY }),
    ).toBe("You paid Linh ¥4,100");
  });

  it("names both people when the owner is in neither side", () => {
    expect(
      formatPaymentToast({ from: tom, to: mai, amount: 4100, currency: JPY }),
    ).toBe("Tom paid Mai ¥4,100");
  });
});
