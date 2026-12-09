import { MemberNet } from "@/features/balance/helpers/settleUp";
import { roundToDecimals } from "@/utils/currency";

type PaymentMove = { fromMemberId: string; toMemberId: string; amount: number };

// The save that cleared the trip: some rounded net was open before, and every
// rounded net is zero after. Decided at save time only, never on revisit (A5).
export function clearsTrip(input: {
  nets: MemberNet[];
  payment: PaymentMove;
  decimalDigits: number;
}): boolean {
  const { nets, payment, decimalDigits } = input;
  const isZero = (net: number) => roundToDecimals(net, decimalDigits) === 0;

  if (nets.every((n) => isZero(n.net))) return false;
  // Paying raises the sender's net and lowers the payee's (getMemberNetForTrip)
  return nets.every((n) => {
    let after = n.net;
    if (n.memberId === payment.fromMemberId) after += payment.amount;
    if (n.memberId === payment.toMemberId) after -= payment.amount;
    return isZero(after);
  });
}
