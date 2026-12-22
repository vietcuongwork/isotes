import { MemberNet } from "@/domain/tripBalance";
import { roundToDecimals } from "@/utils/currency";

type PaymentMove = { fromMemberId: string; toMemberId: string; amount: number };

export function clearsTrip(input: {
  nets: MemberNet[];
  payment: PaymentMove;
  decimalDigits: number;
}): boolean {
  const { nets, payment, decimalDigits } = input;
  const isZero = (net: number) => roundToDecimals(net, decimalDigits) === 0;

  if (nets.every((n) => isZero(n.net))) return false;
  return nets.every((n) => {
    let after = n.net;
    if (n.memberId === payment.fromMemberId) after += payment.amount;
    if (n.memberId === payment.toMemberId) after -= payment.amount;
    return isZero(after);
  });
}
