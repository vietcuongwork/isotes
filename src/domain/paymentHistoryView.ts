import { PaymentHistory, PaymentHistoryEntry } from "@/domain/paymentHistory";
import { paymentMethodLabel } from "@/domain/paymentMethods";
import { Currency } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";
import { TPayment } from "@/types/TPayment";
import { formatShortDate } from "@/utils/date";
import { formatDisplayAmount } from "@/utils/currency";

export type PaymentRowView = {
  id: string;
  payment: TPayment;
  payer: Member;
  title: string; // "Paid Tom" | "Paid you" | "Tom paid you" | "You paid Linh"
  amount: string; // "¥3,000"
  meta: string; // "Cash · Oct 9" | "Cash · Oct 8 · Taxi"
  after: string | null; // "left ¥8,600" | "now square" | "then gets back ¥400"
  label: string; // `${title} ${amount}, ${meta}. Edit payment`
};

export type PaymentHistoryView = {
  rows: PaymentRowView[];
  preview: PaymentRowView[]; // first 3
  seeAll: string | null; // "See all 4 payments" when more than 3
  badge: { text: string; sub: string | null } | null; // "Square on Oct 10", "Owing again since Oct 12"
  sentGot: string; // " · sent ¥13,600 · got ¥400", each part only when not 0
};

const PREVIEW_COUNT = 3;

function afterText(afterNet: number | null, money: (n: number) => string) {
  if (afterNet === null) return null;
  if (afterNet < 0) return `left ${money(-afterNet)}`;
  if (afterNet === 0) return "now square";
  return `then gets back ${money(afterNet)}`;
}

function getTitle(entry: PaymentHistoryEntry, payer: Member, payee: Member) {
  const payeeName = payee.isOwner ? "you" : payee.name;
  if (entry.role === "sent") return `Paid ${payeeName}`;
  return `${payer.isOwner ? "You" : payer.name} paid ${payeeName}`;
}

export function getPaymentHistoryView(input: {
  history: PaymentHistory;
  members: Member[];
  currency: Currency;
  now: Date;
}): PaymentHistoryView {
  const { history, members, currency, now } = input;
  const money = (amount: number) =>
    formatDisplayAmount(amount, currency.symbol, currency.decimalDigits);
  const byId = new Map(members.map((m) => [m.id, m]));

  // A payment whose member was removed has no avatar to show, so it is skipped
  const rows = history.entries.flatMap((entry): PaymentRowView[] => {
    const { payment } = entry;
    const payer = byId.get(payment.fromMemberId);
    const payee = byId.get(payment.toMemberId);
    if (!payer || !payee) return [];
    const title = getTitle(entry, payer, payee);
    const amount = money(payment.amount);
    const meta = [
      paymentMethodLabel(payment.method),
      formatShortDate(payment.date, now),
      ...(payment.note ? [payment.note] : []),
    ].join(" · ");
    return [
      {
        id: payment.id,
        payment,
        payer,
        title,
        amount,
        meta,
        after: afterText(entry.afterNet, money),
        label: `${title} ${amount}, ${meta}. Edit payment`,
      },
    ];
  });

  const badge = history.squareOn
    ? {
        text: `Square on ${formatShortDate(history.squareOn, now)}`,
        sub: history.owingAgainSince
          ? `Owing again since ${formatShortDate(history.owingAgainSince, now)}`
          : null,
      }
    : null;

  const sentGot =
    (history.sent ? ` · sent ${money(history.sent)}` : "") +
    (history.got ? ` · got ${money(history.got)}` : "");

  return {
    rows,
    preview: rows.slice(0, PREVIEW_COUNT),
    seeAll:
      rows.length > PREVIEW_COUNT ? `See all ${rows.length} payments` : null,
    badge,
    sentGot,
  };
}
