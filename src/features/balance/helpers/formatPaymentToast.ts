import { Currency } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";
import { formatDisplayAmount, roundToDecimals } from "@/utils/currency";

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
