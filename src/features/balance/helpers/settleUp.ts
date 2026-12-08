import { roundToDecimals } from "@/utils/currency";

export type Transfer = {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
};
export type MemberNet = { memberId: string; net: number };

type Left = { memberId: string; minor: number };

// Greedy: the largest debtor pays the largest creditor until one side runs out.
// Each step zeroes at least one person, so n people give at most n−1 transfers.
// Works in minor units, so float dust can't leave a 0.0000001 transfer.
// Ties go to the earlier entry: callers pass People tab order.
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

// sign 1 picks the largest creditor, −1 the largest debtor; strict > keeps the first of equals
function pickLargest(left: Left[], sign: 1 | -1): Left | undefined {
  let best: Left | undefined;
  for (const entry of left) {
    const size = entry.minor * sign;
    if (size > 0 && (!best || size > best.minor * sign)) best = entry;
  }
  return best;
}
