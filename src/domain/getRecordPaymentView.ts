import { PaymentSheetMode, TransferRow } from "@/types/TPayment";
import { Currency } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";
import { formatShortDate } from "@/utils/date";
import {
  formatAmountInput,
  formatDisplayAmount,
  parseAmountInput,
  roundToDecimals,
} from "@/utils/currency";

export type RecordPaymentView = {
  title: string; // the sheet's header: "Mark as paid" | "Payment"
  caption: string;
  primary: string; // the main button: "Mark as paid" | "Save changes"
  from: Member; // the pair tile's two avatars
  to: Member;
  deleteBody: string | null; // edit mode's confirm text
  fullAmountInput: string; // what the Full amount chip refills
  pair: string; // "Tom pays you" | "You pay Linh" | "Tom pays Mai"
  pairSub: string; // "owes you ¥9,200" | "you owe ¥9,200" | "owes Mai ¥9,200"
  initialAmountInput: string; // the amount the pad opens with: "9,200"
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

export function getSheetTitle(mode: PaymentSheetMode): string {
  return mode.kind === "edit" ? "Payment" : "Mark as paid";
}

export function getRecordPaymentView(input: {
  mode: PaymentSheetMode;
  amountInput: string;
  currency: Currency;
  now?: Date;
}): RecordPaymentView {
  const { mode, amountInput, currency, now = new Date() } = input;
  if (mode.kind === "edit")
    return getEditView(mode, amountInput, currency, now);
  const { transfer } = mode;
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

  // toFixed keeps trailing zeros, so €1,234.5 prefills as "1,234.50"
  const fullAmountInput = formatAmountInput(
    transfer.amountValue.toFixed(decimalDigits),
    decimalDigits,
  );

  return {
    title: getSheetTitle(mode),
    caption: "isotes doesn’t move money. This records that it happened.",
    primary: "Mark as paid",
    from: transfer.from,
    to: transfer.to,
    deleteBody: null,
    fullAmountInput,
    pair: transfer.sentence,
    pairSub: getPairSub(transfer),
    initialAmountInput: fullAmountInput,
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

function getEditView(
  mode: Extract<PaymentSheetMode, { kind: "edit" }>,
  amountInput: string,
  currency: Currency,
  now: Date,
): RecordPaymentView {
  const { payment, payer, payee, owedWithout, afterText } = mode;
  const { symbol, decimalDigits } = currency;
  const money = (value: number) =>
    formatDisplayAmount(
      roundToDecimals(value, decimalDigits),
      symbol,
      decimalDigits,
    );
  const amount = roundToDecimals(parseAmountInput(amountInput), decimalDigits);
  const limit = roundToDecimals(owedWithout, decimalDigits);
  const isOver = amount > limit;
  const fmtInput = (value: number) =>
    formatAmountInput(value.toFixed(decimalDigits), decimalDigits);
  const payerName = payer.isOwner ? "you" : payer.name;
  const payeeName = payee.isOwner ? "you" : payee.name;
  const cap = (word: string) => word[0].toUpperCase() + word.slice(1);
  const created = new Date(payment.createdAt);
  const createdId = [
    created.getFullYear(),
    String(created.getMonth() + 1).padStart(2, "0"),
    String(created.getDate()).padStart(2, "0"),
  ].join("-");

  return {
    title: getSheetTitle(mode),
    caption: `Recorded ${formatShortDate(createdId, now)}. Balances update when you save.`,
    primary: "Save changes",
    from: payer,
    to: payee,
    deleteBody: `${payer.isOwner ? "Your" : `${payer.name}'s`} ${money(payment.amount)} from ${formatShortDate(payment.date, now)} leaves the trip, and everyone's balances update to match.`,
    fullAmountInput: fmtInput(limit),
    pair: `${cap(payerName)} paid ${payeeName}`,
    pairSub: `${formatShortDate(payment.date, now)} · ${afterText} after it`,
    initialAmountInput: fmtInput(payment.amount),
    amount,
    canSave: amount > 0 && !isOver,
    isOver,
    overMessage: isOver
      ? `That's ${money(amount - limit)} more than ${payerName} ${payer.isOwner ? "owe" : "owes"} in total.`
      : null,
    isFull: amount === limit,
    result: null,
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
