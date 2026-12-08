import { sortOwnerFirst } from "@/domain/memberHelpers";
import { getMemberNetForTrip } from "@/domain/tripBalance";
import { formatExpenseCount } from "@/domain/tripFormat";
import { settleUp } from "@/features/balance/helpers/settleUp";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
import { formatDisplayAmount, roundToDecimals } from "@/utils/currency";

export type NetChip = { tone: "get" | "owe"; text: string };
export type TransferRow = {
  key: string; // `${from.id}-${to.id}`
  from: Member;
  to: Member;
  sentence: string; // "Mai pays Linh", "Tom pays you", "You pay Linh"
  amount: string; // "¥4,100"
};
export type BalanceView = {
  subtitle: string; // "¥96,000 across 14 expenses" | "No expenses yet"
  chip: NetChip | null; // "You get back ¥12,300" | "You owe ¥2,100" | null when square
  transfers: TransferRow[];
};

export function getBalanceView(input: {
  members: Member[];
  expenses: Expense[];
  currency: Currency;
}): BalanceView {
  const { expenses, currency } = input;
  const { symbol, decimalDigits } = currency;
  const money = (amount: number) =>
    formatDisplayAmount(amount, symbol, decimalDigits);

  // People tab order, so settleUp's ties go to You first
  const members = sortOwnerFirst(input.members);
  const nets = members.map((m) => ({
    memberId: m.id,
    net: getMemberNetForTrip(expenses, m.id),
  }));

  const subtitle = getSubtitle(expenses, money);
  const owner = members.find((m) => m.isOwner);
  const ownerNet = nets.find((n) => n.memberId === owner?.id)?.net ?? 0;
  const chip = getOwnerChip(roundToDecimals(ownerNet, decimalDigits), money);

  const byId = new Map(members.map((m) => [m.id, m]));
  const transfers = settleUp(nets, decimalDigits).flatMap((t) => {
    const from = byId.get(t.fromMemberId);
    const to = byId.get(t.toMemberId);
    if (!from || !to) return [];
    return [
      {
        key: `${from.id}-${to.id}`,
        from,
        to,
        sentence: transferSentence(from, to),
        amount: money(t.amount),
      },
    ];
  });

  return { subtitle, chip, transfers };
}

function getSubtitle(
  expenses: Expense[],
  money: (amount: number) => string,
): string {
  if (expenses.length === 0) return "No expenses yet";
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  return `${money(total)} across ${formatExpenseCount(expenses.length)}`;
}

// No chip when your rounded net is zero
function getOwnerChip(
  roundedNet: number,
  money: (amount: number) => string,
): NetChip | null {
  if (roundedNet > 0)
    return { tone: "get", text: `You get back ${money(roundedNet)}` };
  if (roundedNet < 0)
    return { tone: "owe", text: `You owe ${money(-roundedNet)}` };
  return null;
}

function transferSentence(from: Member, to: Member): string {
  if (from.isOwner) return `You pay ${to.name}`;
  if (to.isOwner) return `${from.name} pays you`;
  return `${from.name} pays ${to.name}`;
}
