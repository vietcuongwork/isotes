import { getPaymentHistory } from "@/domain/paymentHistory";
import { sortOwnerFirst } from "@/domain/memberHelpers";
import { getMemberNetForTrip, MemberNet } from "@/domain/tripBalance";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
import { PaymentSheetMode, TPayment } from "@/types/TPayment";
import { formatDisplayAmount, roundToDecimals } from "@/utils/currency";

type EditMode = Extract<PaymentSheetMode, { kind: "edit" }>;

// The edit sheet's mode for one payment, or null when its payer or payee left the trip
export function getPaymentEditMode(input: {
  payment: TPayment;
  expenses: Expense[];
  payments: TPayment[];
  members: Member[];
  currency: Currency;
}): EditMode | null {
  const { payment, expenses, payments, members, currency } = input;
  const { decimalDigits, symbol } = currency;
  const payer = members.find((m) => m.id === payment.fromMemberId);
  const payee = members.find((m) => m.id === payment.toMemberId);
  if (!payer || !payee) return null;

  const netNow = getMemberNetForTrip(expenses, payer.id, payments);
  const owedWithout = Math.max(
    0,
    -roundToDecimals(netNow - payment.amount, decimalDigits),
  );

  const { entries } = getPaymentHistory({
    expenses,
    payments,
    memberId: payer.id,
    decimalDigits,
  });
  const afterNet =
    entries.find((entry) => entry.payment.id === payment.id)?.afterNet ?? 0;
  const money = (value: number) =>
    formatDisplayAmount(value, symbol, decimalDigits);
  const afterText =
    afterNet < 0
      ? `left ${money(-afterNet)}`
      : afterNet === 0
        ? "square"
        : `gets back ${money(afterNet)}`;

  return { kind: "edit", payment, payer, payee, owedWithout, afterText };
}

// Free mode's default payee: the other member owed the most; a tie goes to People order, owner first
export function pickDefaultPayee(
  nets: MemberNet[],
  members: Member[],
  payerId: string,
): Member | undefined {
  let best: Member | undefined;
  let bestNet = 0;
  for (const member of sortOwnerFirst(members)) {
    if (member.id === payerId) continue;
    const net = nets.find((n) => n.memberId === member.id)?.net ?? 0;
    if (net > bestNet) {
      best = member;
      bestNet = net;
    }
  }
  return best;
}
