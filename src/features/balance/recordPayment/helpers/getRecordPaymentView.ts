import { TransferRow } from "@/features/balance/helpers/getBalanceView";
import { Currency } from "@/types/TCreateTrip";
import {
  formatAmountInput,
  formatDisplayAmount,
  parseAmountInput,
  roundToDecimals,
} from "@/utils/currency";

export type RecordPaymentView = {
  pair: string; // "Tom pays you" | "You pay Linh" | "Tom pays Mai"
  pairSub: string; // "owes you ¥9,200" | "you owe ¥9,200" | "owes Mai ¥9,200"
  initialAmountInput: string; // the transfer as the number pad shows it: "9,200"
  amount: number; // the typed amount, rounded to the currency
  canSave: boolean;
  isOver: boolean; // above the transfer: red field border, Mark as paid off
  overMessage: string | null; // "That's ¥800 more than Tom owes you."
  isFull: boolean; // equals the transfer: the Full amount chip in shine
  result: RecordPaymentResult | null; // none when blank or over
};

export type RecordPaymentResult =
  | { tone: "square"; text: string } // "After this, Tom is square with you"
  | { tone: "get"; lead: string; amount: string }; // lead + " ¥4,200"

export function getRecordPaymentView(input: {
  transfer: TransferRow;
  amountInput: string;
  currency: Currency;
}): RecordPaymentView {
  const { transfer, amountInput, currency } = input;
  const { symbol, decimalDigits } = currency;
  const amount = roundToDecimals(parseAmountInput(amountInput), decimalDigits);
  // Both sides rounded before comparing, so dust is never "over" (A4)
  const transferAmount = roundToDecimals(transfer.amountValue, decimalDigits);
  const money = (value: number) =>
    formatDisplayAmount(
      roundToDecimals(value, decimalDigits),
      symbol,
      decimalDigits,
    );

  const isOver = amount > transferAmount;
  const isFull = amount === transferAmount;

  return {
    pair: transfer.sentence,
    pairSub: getPairSub(transfer),
    // toFixed keeps trailing zeros, so €1,234.5 prefills as "1,234.50"
    initialAmountInput: formatAmountInput(
      transfer.amountValue.toFixed(decimalDigits),
      decimalDigits,
    ),
    amount,
    canSave: amount > 0 && !isOver,
    isOver,
    overMessage: isOver
      ? `That's ${money(amount - transferAmount)} more than ${owesPhrase(transfer)}.`
      : null,
    isFull,
    result: getResult({
      transfer,
      isBlank: amount <= 0,
      isOver,
      isFull,
      left: money(transferAmount - amount),
    }),
  };
}

function getResult(input: {
  transfer: TransferRow;
  isBlank: boolean;
  isOver: boolean;
  isFull: boolean;
  left: string;
}): RecordPaymentResult | null {
  const { transfer, isBlank, isOver, isFull, left } = input;
  if (isBlank || isOver) return null;
  const { payer, owe, payee } = pairWords(transfer);
  if (isFull) {
    const is = transfer.from.isOwner ? "you're" : `${payer} is`;
    return { tone: "square", text: `After this, ${is} square with ${payee}` };
  }
  return {
    tone: "get",
    lead: `After this, ${payer} still ${owe} ${payee}`,
    amount: left,
  };
}

// "you" for the owner on either side; "you owe", "Tom owes"
function pairWords(transfer: TransferRow) {
  const { from, to } = transfer;
  return {
    payer: from.isOwner ? "you" : from.name,
    owe: from.isOwner ? "owe" : "owes",
    payee: to.isOwner ? "you" : to.name,
  };
}

function owesPhrase(transfer: TransferRow): string {
  const { payer, owe, payee } = pairWords(transfer);
  return `${payer} ${owe} ${payee}`;
}

function getPairSub(transfer: TransferRow): string {
  const { from, to, amount } = transfer;
  if (from.isOwner) return `you owe ${amount}`;
  if (to.isOwner) return `owes you ${amount}`;
  return `owes ${to.name} ${amount}`;
}
