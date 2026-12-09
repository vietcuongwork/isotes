import { Currency } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";
import { formatDisplayAmount, roundToDecimals } from "@/utils/currency";

// The Undo toast after a save: "Tom paid you ¥9,200", "You paid Linh ¥4,100"
export function formatPaymentToast(input: {
  from: Member;
  to: Member;
  amount: number;
  currency: Currency;
}): string {
  const { from, to, amount, currency } = input;
  const { symbol, decimalDigits } = currency;
  const payer = from.isOwner ? "You" : from.name;
  const payee = to.isOwner ? "you" : to.name;
  const money = formatDisplayAmount(
    roundToDecimals(amount, decimalDigits),
    symbol,
    decimalDigits,
  );
  return `${payer} paid ${payee} ${money}`;
}
