import { Member, SplitMethod } from "@/types/TExpense";
import { ExpenseSnapshot } from "@/types/TExpenseRevision";

interface SnapshotExpense {
  amount: number;
  description: string | null;
  activityId: string;
  date: string;
  splitMethod: SplitMethod;
  paidByMemberId: string;
  // The currency lens; omitted or null when paid in the trip currency
  paidCurrencyCode?: string | null;
  paidAmount?: number | null;
  rate?: number | null;
}

interface SnapshotSplit {
  memberId: string;
  individualAmount: number;
  shares?: number | null;
  paidIndividualAmount?: number | null;
}

export function buildExpenseSnapshot(
  expense: SnapshotExpense,
  splits: SnapshotSplit[],
  people: Pick<Member, "id" | "name" | "memberColor">[],
): ExpenseSnapshot {
  const namedIds = new Set([
    expense.paidByMemberId,
    ...splits.map((split) => split.memberId),
  ]);
  return {
    version: 2,
    amount: expense.amount,
    description: expense.description || null,
    activityId: expense.activityId,
    date: expense.date,
    splitMethod: expense.splitMethod,
    paidByMemberId: expense.paidByMemberId,
    paidCurrencyCode: expense.paidCurrencyCode ?? null,
    paidAmount: expense.paidAmount ?? null,
    rate: expense.rate ?? null,
    splits: splits.map((split) => ({
      memberId: split.memberId,
      individualAmount: split.individualAmount,
      shares: split.shares ?? null,
      paidIndividualAmount: split.paidIndividualAmount ?? null,
    })),
    people: people
      .filter((person) => namedIds.has(person.id))
      .map(({ id, name, memberColor }) => ({ id, name, color: memberColor })),
  };
}

// The compared fields as one string, splits in member order
function comparable(snapshot: ExpenseSnapshot): string {
  return JSON.stringify([
    snapshot.amount,
    snapshot.description,
    snapshot.activityId,
    snapshot.date,
    snapshot.splitMethod,
    snapshot.paidByMemberId,
    snapshot.paidCurrencyCode,
    snapshot.paidAmount,
    snapshot.rate,
    [...snapshot.splits]
      .sort((a, b) => a.memberId.localeCompare(b.memberId))
      .map((s) => [
        s.memberId,
        s.individualAmount,
        s.shares,
        s.paidIndividualAmount,
      ]),
  ]);
}

// `people` and `version` are left out: a rename is not an edit
export function isSnapshotChanged(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
): boolean {
  return comparable(a) !== comparable(b);
}
