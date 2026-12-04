import { buildExpenseSnapshot } from "@/domain/expenseRevision";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
import { ExpenseRevision, ExpenseSnapshot } from "@/types/TExpenseRevision";
import { formatDisplayAmount } from "@/utils/currency";
import { formatSaveTime } from "@/utils/date";

// In the order the sheet names them
export type ChangeKind =
  | "amount"
  | "split"
  | "people"
  | "paidBy"
  | "description"
  | "activity"
  | "date";

export interface SaveRow {
  kind: "save";
  id: string;
  summary: string;
  time: string;
  total: string;
  totalChanged: boolean;
  quiet: boolean;
  accessibilityLabel: string;
}

export interface CreatedHistoryRow {
  kind: "created";
  time: string;
  total: string;
  accessibilityLabel: string;
}

export type HistoryRow = SaveRow | CreatedHistoryRow;

const KIND_NAMES: Record<ChangeKind, string> = {
  amount: "amount",
  split: "split",
  people: "people",
  paidBy: "paid by",
  description: "description",
  activity: "activity",
  date: "date",
};

const QUIET_KINDS: ChangeKind[] = ["description", "activity", "date"];

// "a", "a and b", "a, b and c"
function joinNames(names: string[]): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function getEditedCountLabel(count: number): string {
  if (count === 1) return "Edited once";
  if (count === 2) return "Edited twice";
  return `Edited ${count} times`;
}

export function getLiveSnapshot(
  expense: Expense,
  members: Member[],
): ExpenseSnapshot {
  return buildExpenseSnapshot(
    { ...expense, activityId: expense.activity.id },
    expense.splits,
    members,
  );
}

// Oldest first: each revision is the expense before one save, the live one is last
export function getVersions(
  revisions: ExpenseRevision[],
  live: ExpenseSnapshot,
): ExpenseSnapshot[] {
  return [...revisions.map((revision) => revision.snapshot), live];
}

// A new method, or the same method with a typed value changed for someone in both.
// "equally" has no typed value: a new total or new people already name their own kind
function isSplitChanged(a: ExpenseSnapshot, b: ExpenseSnapshot): boolean {
  if (a.splitMethod !== b.splitMethod) return true;
  if (a.splitMethod === "equally") return false;
  const field = a.splitMethod === "amounts" ? "individualAmount" : "shares";
  return b.splits.some((after) => {
    const before = a.splits.find((s) => s.memberId === after.memberId);
    return before !== undefined && before[field] !== after[field];
  });
}

function isPeopleChanged(a: ExpenseSnapshot, b: ExpenseSnapshot): boolean {
  const before = new Set(a.splits.map((s) => s.memberId));
  return (
    a.splits.length !== b.splits.length ||
    b.splits.some((s) => !before.has(s.memberId))
  );
}

export function getChangedKinds(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
): ChangeKind[] {
  const changed: [ChangeKind, boolean][] = [
    ["amount", a.amount !== b.amount],
    ["split", isSplitChanged(a, b)],
    ["people", isPeopleChanged(a, b)],
    ["paidBy", a.paidByMemberId !== b.paidByMemberId],
    ["description", a.description !== b.description],
    ["activity", a.activityId !== b.activityId],
    ["date", a.date !== b.date],
  ];
  return changed.filter(([, isChanged]) => isChanged).map(([kind]) => kind);
}

// `short` names two fields at most; `full` is what VoiceOver reads
export function getSummaryLabel(kinds: ChangeKind[]) {
  const names = kinds.map((kind) => KIND_NAMES[kind]);
  const short =
    names.length > 2
      ? `${names[0]}, ${names[1]} and ${names.length - 2} more`
      : joinNames(names);
  return { short: capitalize(short), full: capitalize(joinNames(names)) };
}

export function isQuietSave(kinds: ChangeKind[]): boolean {
  return kinds.every((kind) => QUIET_KINDS.includes(kind));
}

// Newest first: one row per save, then Created. `revisions` come oldest first
export function getSaveRows(input: {
  revisions: ExpenseRevision[];
  expense: Expense;
  members: Member[];
  currency: Currency;
  uses24h: boolean;
}): HistoryRow[] {
  const { revisions, expense, members, currency, uses24h } = input;
  const versions = getVersions(revisions, getLiveSnapshot(expense, members));
  const formatTotal = (version: ExpenseSnapshot) =>
    formatDisplayAmount(
      version.amount,
      currency.symbol,
      currency.decimalDigits,
    );

  const saves = revisions.map((revision, i): SaveRow => {
    const before = versions[i];
    const after = versions[i + 1];
    const kinds = getChangedKinds(before, after);
    const label = getSummaryLabel(kinds);
    const time = formatSaveTime(revision.createdAt, uses24h);
    const total = formatTotal(after);
    return {
      kind: "save",
      id: revision.id,
      summary: label.short,
      time,
      total,
      totalChanged: before.amount !== after.amount,
      quiet: isQuietSave(kinds),
      accessibilityLabel: `${label.full} changed, ${time}, total ${total}`,
    };
  });

  // expenses.created_at is in seconds
  const createdTime = formatSaveTime(expense.createdAt * 1000, uses24h);
  const createdTotal = formatTotal(versions[0]);
  const created: CreatedHistoryRow = {
    kind: "created",
    time: createdTime,
    total: createdTotal,
    accessibilityLabel: `Created, ${createdTime}, ${createdTotal}`,
  };

  return [...saves.reverse(), created];
}
