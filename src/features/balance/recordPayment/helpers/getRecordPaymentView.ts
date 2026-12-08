import { TransferRow } from "@/features/balance/helpers/getBalanceView";
import { Currency } from "@/types/TCreateTrip";
import {
  formatAmountInput,
  parseAmountInput,
  roundToDecimals,
} from "@/utils/currency";

export type RecordPaymentView = {
  pair: string; // "Tom pays you" | "You pay Linh" | "Tom pays Mai"
  pairSub: string; // "owes you ¥9,200" | "you owe ¥9,200" | "owes Mai ¥9,200"
  initialAmountInput: string; // the transfer as the number pad shows it: "9,200"
  amount: number; // the typed amount, rounded to the currency
  canSave: boolean;
};

export function getRecordPaymentView(input: {
  transfer: TransferRow;
  amountInput: string;
  currency: Currency;
}): RecordPaymentView {
  const { transfer, amountInput, currency } = input;
  const { decimalDigits } = currency;
  const amount = roundToDecimals(parseAmountInput(amountInput), decimalDigits);

  return {
    pair: transfer.sentence,
    pairSub: getPairSub(transfer),
    // toFixed keeps trailing zeros, so €1,234.5 prefills as "1,234.50"
    initialAmountInput: formatAmountInput(
      transfer.amountValue.toFixed(decimalDigits),
      decimalDigits,
    ),
    amount,
    canSave: amount > 0,
  };
}

function getPairSub(transfer: TransferRow): string {
  const { from, to, amount } = transfer;
  if (from.isOwner) return `you owe ${amount}`;
  if (to.isOwner) return `owes you ${amount}`;
  return `owes ${to.name} ${amount}`;
}
