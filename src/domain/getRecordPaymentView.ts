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

type RecordPaymentView = {
  title: string;
  caption: string;
  primary: string;
  from: Member;
  to: Member;
  deleteBody: string | null;
  fullAmountInput: string;
  pair: string;
  pairSub: string;
  initialAmountInput: string;
  amount: number;
  canSave: boolean;
  isOver: boolean;
  overMessage: string | null;
  isFull: boolean;
  result: RecordPaymentResult | null;
};

export type RecordPaymentResult =
  | { tone: "square"; text: string }
  | { tone: "get"; lead: string; amount: string };

export function getSheetTitle(mode: PaymentSheetMode): string {
  if (mode.kind === "edit") return "Payment";
  return mode.kind === "free" ? "Record a payment" : "Mark as paid";
}

export function getRecordPaymentView(input: {
  mode: PaymentSheetMode;
  amountInput: string;
  currency: Currency;
  now?: Date;
  payeeId?: string;
}): RecordPaymentView {
  const { mode, amountInput, currency, now = new Date(), payeeId } = input;
  if (mode.kind === "edit")
    return getEditView(mode, amountInput, currency, now);
  if (mode.kind === "free")
    return getFreeView(mode, amountInput, currency, payeeId);
  const { transfer } = mode;
  const { symbol, decimalDigits } = currency;
  const amount = roundToDecimals(parseAmountInput(amountInput), decimalDigits);
  const transferAmount = roundToDecimals(transfer.amountValue, decimalDigits);
  const money = (value: number) =>
    formatDisplayAmount(
      roundToDecimals(value, decimalDigits),
      symbol,
      decimalDigits,
    );

  const isOver = amount > transferAmount;
  const isFull = amount === transferAmount;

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

function getFreeView(
  mode: Extract<PaymentSheetMode, { kind: "free" }>,
  amountInput: string,
  currency: Currency,
  payeeId: string | undefined,
): RecordPaymentView {
  const { payer, payees, owedTotal } = mode;
  const { symbol, decimalDigits } = currency;
  const payee = payees.find((m) => m.id === payeeId) ?? payees[0];
  const money = (value: number) =>
    formatDisplayAmount(
      roundToDecimals(value, decimalDigits),
      symbol,
      decimalDigits,
    );
  const amount = roundToDecimals(parseAmountInput(amountInput), decimalDigits);
  const total = roundToDecimals(owedTotal, decimalDigits);
  const isOver = amount > total;
  const isFull = amount === total;
  const payerName = payer.isOwner ? "you" : payer.name;
  const owe = payer.isOwner ? "owe" : "owes";
  const payeeName = payee.isOwner ? "you" : payee.name;
  const cap = (word: string) => word[0].toUpperCase() + word.slice(1);
  const fullAmountInput = formatAmountInput(
    owedTotal.toFixed(decimalDigits),
    decimalDigits,
  );
  const hasResult = amount > 0 && !isOver;

  let result: RecordPaymentResult | null = null;
  if (hasResult && isFull) {
    const is = payer.isOwner ? "you're" : `${payer.name} is`;
    result = { tone: "square", text: `After this, ${is} square` };
  } else if (hasResult) {
    result = {
      tone: "get",
      lead: `After this, ${payerName} still ${owe}`,
      amount: money(total - amount),
    };
  }

  return {
    title: getSheetTitle(mode),
    caption: "isotes doesn’t move money. This records that it happened.",
    primary: "Mark as paid",
    from: payer,
    to: payee,
    deleteBody: null,
    fullAmountInput,
    pair: `${cap(payerName)} ${payer.isOwner ? "pay" : "pays"} ${payeeName}`,
    pairSub: `${payer.isOwner ? "you owe" : "owes"} ${money(total)} in total`,
    initialAmountInput: fullAmountInput,
    amount,
    canSave: amount > 0 && !isOver,
    isOver,
    overMessage: isOver
      ? `That's ${money(amount - total)} more than ${payerName} ${owe} in total.`
      : null,
    isFull,
    result,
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
