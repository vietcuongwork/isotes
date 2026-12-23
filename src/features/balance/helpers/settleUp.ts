import { MemberNet } from "@/domain/tripBalance";
import { roundToDecimals } from "@/utils/currency";

type Transfer = {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
};

type Left = { memberId: string; minor: number };

export function settleUp(nets: MemberNet[], decimalDigits: number): Transfer[] {
  const scale = 10 ** decimalDigits;
  const left: Left[] = nets.map((n) => ({
    memberId: n.memberId,
    minor: Math.round(roundToDecimals(n.net, decimalDigits) * scale),
  }));
  const transfers: Transfer[] = [];
  for (;;) {
    const debtor = pickLargest(left, -1);
    const creditor = pickLargest(left, 1);
    if (!debtor || !creditor) return transfers;
    const minor = Math.min(-debtor.minor, creditor.minor);
    debtor.minor += minor;
    creditor.minor -= minor;
    transfers.push({
      fromMemberId: debtor.memberId,
      toMemberId: creditor.memberId,
      amount: minor / scale,
    });
  }
}

function pickLargest(left: Left[], sign: 1 | -1): Left | undefined {
  let best: Left | undefined;
  for (const entry of left) {
    const size = entry.minor * sign;
    if (size > 0 && (!best || size > best.minor * sign)) best = entry;
  }
  return best;
}
