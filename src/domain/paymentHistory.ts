import { getMemberNetForExpense } from "@/domain/tripBalance";
import { Expense } from "@/types/TExpense";
import { TPayment } from "@/types/TPayment";
import { roundToDecimals } from "@/utils/currency";

export type PaymentHistoryEntry = {
  payment: TPayment;
  role: "sent" | "got";
  afterNet: number | null; // payer's net right after it, rounded; null when got
};

export type PaymentHistory = {
  entries: PaymentHistoryEntry[]; // newest first
  sent: number;
  got: number;
  squareOn: string | null; // latest dateId an owing net reached 0
  owingAgainSince: string | null; // only while the net is negative now
};

type Event =
  | { kind: "expense"; date: string; createdAt: number; expense: Expense }
  | { kind: "payment"; date: string; createdAt: number; payment: TPayment };

// On one date the expenses come first, then payments; each kind by createdAt
function compareEvents(a: Event, b: Event): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.kind !== b.kind) return a.kind === "expense" ? -1 : 1;
  return a.createdAt - b.createdAt;
}

// Walks the trip's events in order, tracking one member's running net
export function getPaymentHistory(input: {
  expenses: Expense[];
  payments: TPayment[];
  memberId: string;
  decimalDigits: number;
}): PaymentHistory {
  const { expenses, payments, memberId, decimalDigits } = input;
  const events: Event[] = [
    ...expenses.map((expense): Event => ({
      kind: "expense",
      date: expense.date,
      createdAt: expense.createdAt,
      expense,
    })),
    ...payments.map((payment): Event => ({
      kind: "payment",
      date: payment.date,
      createdAt: payment.createdAt,
      payment,
    })),
  ].sort(compareEvents);

  const entries: PaymentHistoryEntry[] = [];
  let net = 0;
  let sent = 0;
  let got = 0;
  let squareOn: string | null = null;
  let owingAgainSince: string | null = null;

  for (const event of events) {
    const before = roundToDecimals(net, decimalDigits);
    let entry: PaymentHistoryEntry | null = null;

    if (event.kind === "expense") {
      net += getMemberNetForExpense(
        event.expense,
        event.expense.splits,
        memberId,
      );
    } else if (event.payment.fromMemberId === memberId) {
      net += event.payment.amount;
      sent += event.payment.amount;
      entry = { payment: event.payment, role: "sent", afterNet: null };
    } else if (event.payment.toMemberId === memberId) {
      net -= event.payment.amount;
      got += event.payment.amount;
      entry = { payment: event.payment, role: "got", afterNet: null };
    }

    const after = roundToDecimals(net, decimalDigits);
    if (entry?.role === "sent") entry.afterNet = after;
    if (entry) entries.push(entry);

    if (before < 0 && after === 0) {
      squareOn = event.date;
      owingAgainSince = null;
    } else if (before >= 0 && after < 0 && squareOn && !owingAgainSince) {
      owingAgainSince = event.date;
    }
  }

  const finalNet = roundToDecimals(net, decimalDigits);
  return {
    entries: entries.reverse(),
    sent: roundToDecimals(sent, decimalDigits),
    got: roundToDecimals(got, decimalDigits),
    squareOn,
    owingAgainSince: finalNet < 0 ? owingAgainSince : null,
  };
}
