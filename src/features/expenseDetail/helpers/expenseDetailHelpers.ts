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

function formatMoney(n: number, currency: Currency): string {
  return formatDisplayAmount(n, currency.symbol, currency.decimalDigits);
}

export function getDisplayName(member: Member): string {
  return member.isOwner ? "You" : member.name;
}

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
    result = `${formatMoney(expense.amount / totalShares, currency)} per share`;
  } else if (expense.splitMethod === "amounts" && min !== max) {
    result = `${formatMoney(min, currency)} to ${formatMoney(max, currency)} each`;
  } else {
    // Equally: the payer's row holds the rounding remainder, so the smallest
    // row is the plain share.
    result = `${formatMoney(min, currency)} each`;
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
  const payer = members.find((m) => m.id === expense.paidByMemberId);

  const rows: SplitSheetRow[] = [];
  for (const m of members) {
    const row = expense.splits.find((s) => s.memberId === m.id);
    if (!row) continue;
    const share = formatMoney(row.individualAmount, currency);
    const paid = m.id === expense.paidByMemberId;
    const caption = paid
      ? `Paid ${formatMoney(expense.amount, currency)}`
      : undefined;
    const sharesLabel =
      expense.splitMethod === "shares"
        ? `${row.shares ?? 0} ${row.shares === 1 ? "share" : "shares"}`
        : undefined;
    rows.push({
      id: m.id,
      name: getDisplayName(m),
      initial: getInitial(m.name),
      color: m.memberColor,
      share,
      caption,
      sharesLabel,
      accessibilityLabel: [
        getDisplayName(m),
        share,
        sharesLabel,
        paid ? `paid ${formatMoney(expense.amount, currency)}` : undefined,
      ]
        .filter(Boolean)
        .join(", "),
    });
  }

  return {
    title: SPLIT_TITLES[expense.splitMethod],
    amountLine: formatMoney(expense.amount, currency),
    paidByLine: `paid by ${payer ? getDisplayName(payer) : ""}`,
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

// The edit draft belongs to one expense: it goes once the screen shows another
export function shouldEndEdit(
  editingExpenseId: string | null,
  currentId: string | undefined,
): boolean {
  return (
    editingExpenseId !== null &&
    currentId !== undefined &&
    currentId !== editingExpenseId
  );
}

// "Edited once", "Edited twice", "Edited 3 times"
export function getEditedCountLabel(count: number): string {
  if (count === 1) return "Edited once";
  if (count === 2) return "Edited twice";
  return `Edited ${count} times`;
}

// "Edited twice · last Oct 13 by You". Every save is the trip owner's, so no name is stored
export function getEditHistorySubtitle(
  count: number,
  lastAt: number | null,
  now: Date,
): string {
  const label = getEditedCountLabel(count);
  if (lastAt === null) return label;
  const last = new Date(lastAt);
  const isToday = last.toDateString() === now.toDateString();
  const day = isToday
    ? "today"
    : last.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: last.getFullYear() === now.getFullYear() ? undefined : "numeric",
      });
  return `${label} · last ${day} by You`;
}
