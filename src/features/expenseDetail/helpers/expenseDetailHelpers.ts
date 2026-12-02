import { Currency } from "@/types/TCreateTrip";
import { Expense, Member, Split } from "@/types/TExpense";
import { getInitial } from "@/utils/utils";
import { getMemberNetForExpense } from "@/domain/tripBalance";
import { formatDisplayAmount, roundToDecimals } from "@/utils/currency";

// The amount exists only when there is money to settle.
export type ExpensePosition =
  | { tone: "owe" | "get"; label: string; amount: number }
  | { tone: "neutral"; label: string };

export interface SplitSheetRow {
  id: string;
  name: string;
  initial: string;
  color: Member["memberColor"];
  share: string;
  caption?: string;
  sharesLabel?: string;
  accessibilityLabel: string;
}

const SPLIT_TITLES: Record<Expense["splitMethod"], string> = {
  equally: "Split equally",
  amounts: "Split by amounts",
  shares: "Split by shares",
};

// The viewer's position on one expense. Amounts are real columns, so the net
// is rounded the way ExpenseRow's getNetLine rounds it.
export function getExpensePosition(input: {
  expense: Pick<Expense, "paidByMemberId" | "amount">;
  splits: Pick<Split, "memberId" | "individualAmount">[];
  ownerId: string;
  payerName: string;
  decimalDigits: number;
}): ExpensePosition {
  const { expense, splits, ownerId, payerName, decimalDigits } = input;
  const inSplit = splits.some((s) => s.memberId === ownerId);
  const youPaid = expense.paidByMemberId === ownerId;
  const net = roundToDecimals(
    getMemberNetForExpense(expense, splits, ownerId),
    decimalDigits,
  );

  if (youPaid && inSplit && splits.length === 1)
    return { tone: "neutral", label: "Just you, nothing to settle" };
  if (youPaid) return { tone: "get", label: "You get back", amount: net };
  if (inSplit)
    return { tone: "owe", label: `You owe ${payerName}`, amount: -net };
  return { tone: "neutral", label: "You're not in this split" };
}

export function getPagerState(index: number, total: number) {
  return {
    label: `Expense ${index + 1} of ${total}`,
    canUp: index > 0,
    canDown: index < total - 1,
  };
}

export function getCountLabel(count: number): string {
  return count === 1 ? "1 person" : `${count} people`;
}

export function getSplitSummary(input: {
  expense: Pick<Expense, "amount" | "splitMethod" | "splits">;
  currency: Currency;
}) {
  const { expense, currency } = input;
  const money = (n: number) =>
    formatDisplayAmount(n, currency.symbol, currency.decimalDigits);
  const amounts = expense.splits.map((s) => s.individualAmount);
  const min = Math.min(...amounts);
  const max = Math.max(...amounts);

  const title = SPLIT_TITLES[expense.splitMethod];
  const countLabel = getCountLabel(expense.splits.length);

  let result: string;
  if (expense.splitMethod === "shares") {
    const totalShares = expense.splits.reduce(
      (sum, s) => sum + (s.shares ?? 0),
      0,
    );
    result = `${money(expense.amount / totalShares)} per share`;
  } else if (expense.splitMethod === "amounts" && min !== max) {
    result = `${money(min)} to ${money(max)} each`;
  } else {
    // Equally: the payer's row holds the rounding remainder, so the smallest
    // row is the plain share.
    result = `${money(min)} each`;
  }

  return {
    title,
    countLabel,
    label: `${title} · ${countLabel}`,
    result,
    accessibilityLabel: `${title} between ${countLabel}, ${result}. View the split`,
  };
}

// The read-only split sheet: one row per person in the split, in trip order.
export function getSplitSheet(input: {
  expense: Expense;
  members: Member[];
  currency: Currency;
}) {
  const { expense, members, currency } = input;
  const money = (n: number) =>
    formatDisplayAmount(n, currency.symbol, currency.decimalDigits);
  const displayName = (m: Member) => (m.isOwner ? "You" : m.name);
  const payer = members.find((m) => m.id === expense.paidByMemberId);

  const rows: SplitSheetRow[] = [];
  for (const m of members) {
    const row = expense.splits.find((s) => s.memberId === m.id);
    if (!row) continue;
    const share = money(row.individualAmount);
    const paid = m.id === expense.paidByMemberId;
    const caption = paid ? `Paid ${money(expense.amount)}` : undefined;
    const sharesLabel =
      expense.splitMethod === "shares"
        ? `${row.shares ?? 0} ${row.shares === 1 ? "share" : "shares"}`
        : undefined;
    rows.push({
      id: m.id,
      name: displayName(m),
      initial: getInitial(m.name),
      color: m.memberColor,
      share,
      caption,
      sharesLabel,
      accessibilityLabel: [
        displayName(m),
        share,
        sharesLabel,
        paid ? `paid ${money(expense.amount)}` : undefined,
      ]
        .filter(Boolean)
        .join(", "),
    });
  }

  return {
    title: SPLIT_TITLES[expense.splitMethod],
    amountLine: money(expense.amount),
    paidByLine: `paid by ${payer ? displayName(payer) : ""}`,
    countLabel: getCountLabel(rows.length),
    rows,
  };
}

// The page to show after a delete: the one above, the new first, or none when empty
export function getIndexAfterDelete(
  deletedIndex: number,
  remaining: number,
): number | null {
  if (remaining === 0) return null;
  return deletedIndex === 0 ? 0 : deletedIndex - 1;
}
