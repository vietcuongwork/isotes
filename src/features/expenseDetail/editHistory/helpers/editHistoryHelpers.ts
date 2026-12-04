import { ACTIVITIES } from "@/domain/activities";
import { buildExpenseSnapshot } from "@/domain/expenseRevision";
import { getDisplayName } from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member, MemberColor, SplitMethod } from "@/types/TExpense";
import { ExpenseRevision, ExpenseSnapshot } from "@/types/TExpenseRevision";
import { formatDisplayAmount } from "@/utils/currency";
import { formatSaveTime, formatShortDate } from "@/utils/date";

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
  changes: ChangeRow[];
}

export interface CreatedHistoryRow {
  kind: "created";
  time: string;
  total: string;
  accessibilityLabel: string;
}

export type HistoryRow = SaveRow | CreatedHistoryRow;

export interface PersonView {
  id: string;
  name: string;
  color: MemberColor;
  isYou: boolean;
}

export type ChangeRow =
  | {
      kind: "amount" | "description" | "activity" | "date";
      from: string;
      to: string;
      fromLabel: string;
      toLabel: string;
    }
  | { kind: "paidBy"; from: PersonView; to: PersonView }
  | { kind: "people"; text: string; accessibilityLabel: string }
  | { kind: "split"; from: string; to: string };

// The kinds shown as plain old and new text
export type TextChangeRow = Extract<ChangeRow, { fromLabel: string }>;

interface ChangeContext {
  members: Member[];
  // Every version of the expense, oldest first: where a deleted member's name comes from
  snapshots: ExpenseSnapshot[];
  currency: Currency;
  now: Date;
}

const KIND_NAMES: Record<ChangeKind, string> = {
  amount: "amount",
  split: "split",
  people: "people",
  paidBy: "paid by",
  description: "description",
  activity: "activity",
  date: "date",
};

const METHOD_NAMES: Record<SplitMethod, string> = {
  equally: "Equally",
  amounts: "By amounts",
  shares: "By shares",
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

// The member as they are now; a deleted one as the newest snapshot naming them stored them.
// `snapshots` come oldest first
export function resolvePerson(
  id: string,
  members: Member[],
  snapshots: ExpenseSnapshot[],
): PersonView {
  const member = members.find((m) => m.id === id);
  if (member)
    return {
      id,
      name: getDisplayName(member),
      color: member.memberColor,
      isYou: member.isOwner,
    };
  const stored = snapshots
    .flatMap((snapshot) => snapshot.people)
    .reverse()
    .find((person) => person.id === id);
  return {
    id,
    name: stored?.name ?? "Removed person",
    color: stored?.color ?? "sand",
    isYou: false,
  };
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

function formatMoney(amount: number, currency: Currency): string {
  return formatDisplayAmount(amount, currency.symbol, currency.decimalDigits);
}

function getMethodLabel(snapshot: ExpenseSnapshot): string {
  const name = METHOD_NAMES[snapshot.splitMethod];
  if (snapshot.splitMethod !== "shares") return name;
  const total = snapshot.splits.reduce((sum, s) => sum + (s.shares ?? 0), 0);
  return `${name} · ${total} ${total === 1 ? "share" : "shares"}`;
}

// "3 → 3 · Tom joined, Linh left"
function getPeopleText(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  context: ChangeContext,
): string {
  const namesMissingFrom = (from: ExpenseSnapshot, other: ExpenseSnapshot) =>
    from.splits
      .filter((s) => !other.splits.some((o) => o.memberId === s.memberId))
      .map(
        (s) =>
          resolvePerson(s.memberId, context.members, context.snapshots).name,
      );
  const joined = namesMissingFrom(b, a);
  const left = namesMissingFrom(a, b);
  const moves = [
    joined.length > 0 ? `${joinNames(joined)} joined` : "",
    left.length > 0 ? `${joinNames(left)} left` : "",
  ].filter(Boolean);
  return `${a.splits.length} → ${b.splits.length} · ${moves.join(", ")}`;
}

function getChangeRow(
  kind: ChangeKind,
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  context: ChangeContext,
): ChangeRow {
  const { members, snapshots, currency, now } = context;
  const textRow = (
    textKind: "amount" | "description" | "activity" | "date",
    read: (version: ExpenseSnapshot) => string,
  ): ChangeRow => {
    const from = read(a);
    const to = read(b);
    return {
      kind: textKind,
      from: from || "—",
      to: to || "—",
      fromLabel: from || "none",
      toLabel: to || "none",
    };
  };

  switch (kind) {
    case "amount":
      return textRow(kind, (v) => formatMoney(v.amount, currency));
    case "description":
      return textRow(kind, (v) => v.description ?? "");
    case "activity":
      return textRow(
        kind,
        (v) =>
          ACTIVITIES.find((activity) => activity.id === v.activityId)?.label ??
          "",
      );
    case "date":
      return textRow(kind, (v) => formatShortDate(v.date, now));
    case "paidBy":
      return {
        kind,
        from: resolvePerson(a.paidByMemberId, members, snapshots),
        to: resolvePerson(b.paidByMemberId, members, snapshots),
      };
    case "people": {
      const text = getPeopleText(a, b, context);
      return { kind, text, accessibilityLabel: text };
    }
    case "split":
      return { kind, from: getMethodLabel(a), to: getMethodLabel(b) };
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

// One row per changed field, in the summary order
export function getChangeRows(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  context: ChangeContext,
): ChangeRow[] {
  return getChangedKinds(a, b).map((kind) => getChangeRow(kind, a, b, context));
}

// Newest first: one row per save, then Created. `revisions` come oldest first
export function getSaveRows(input: {
  revisions: ExpenseRevision[];
  expense: Expense;
  members: Member[];
  currency: Currency;
  uses24h: boolean;
  now?: Date;
}): HistoryRow[] {
  const { revisions, expense, members, currency, uses24h } = input;
  const versions = getVersions(revisions, getLiveSnapshot(expense, members));
  const formatTotal = (version: ExpenseSnapshot) =>
    formatMoney(version.amount, currency);
  const context: ChangeContext = {
    members,
    snapshots: versions,
    currency,
    now: input.now ?? new Date(),
  };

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
      changes: getChangeRows(before, after, context),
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
