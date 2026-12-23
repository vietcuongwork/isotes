import { ACTIVITIES } from "@/domain/activities";
import { CURRENCY_OPTIONS } from "@/domain/currencies";
import { formatRate, formatRateValue } from "@/domain/currencyLens";
import { buildExpenseSnapshot } from "@/domain/expenseRevision";
import { getOwnerId } from "@/domain/memberHelpers";
import { getDisplayName } from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member, MemberColor, SplitMethod } from "@/types/TExpense";
import { ExpenseRevision, ExpenseSnapshot } from "@/types/TExpenseRevision";
import { formatDisplayAmount, roundToDecimals } from "@/utils/currency";
import { formatSaveTime, formatShortDate } from "@/utils/date";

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
  shares: ShareRow[] | null;
  position: ShareLine | null;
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
      kind: "amount";
      from: string;
      to: string;
      fromLabel: string;
      toLabel: string;
      rateLine?: RateLine;
    }
  | {
      kind: "description" | "activity" | "date";
      from: string;
      to: string;
      fromLabel: string;
      toLabel: string;
    }
  | { kind: "paidBy"; from: PersonView; to: PersonView }
  | { kind: "people"; text: string; accessibilityLabel: string }
  | { kind: "split"; from: string; to: string };

type MoneyTone = "get" | "owe";

interface RateLine {
  text: string;
  accessibilityLabel: string;
}

export interface ShareRow {
  person: PersonView;
  from: string;
  to: string;
  delta: string;
  badge: "joined" | "left" | null;
  sharesSuffix: string | null;
  isYou: boolean;
  tone: MoneyTone | null;
  accessibilityLabel: string;
}

export interface ShareLine {
  kind: "fell" | "rose" | "out";
  text: string;
  amount: string;
  short: string;
}

export type TextChangeRow = Extract<ChangeRow, { fromLabel: string }>;
export type AmountChangeRowData = Extract<ChangeRow, { kind: "amount" }>;

interface ChangeContext {
  members: Member[];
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

function joinNames(names: string[]): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function getLiveSnapshot(
  expense: Expense,
  members: Member[],
): ExpenseSnapshot {
  return buildExpenseSnapshot(
    {
      ...expense,
      activityId: expense.activity.id,
      paidCurrencyCode: expense.paid?.currency.code ?? null,
      paidAmount: expense.paid?.amount ?? null,
      rate: expense.paid?.rate ?? null,
    },
    expense.splits,
    members,
  );
}

export function getVersions(
  revisions: ExpenseRevision[],
  live: ExpenseSnapshot,
): ExpenseSnapshot[] {
  return [...revisions.map((revision) => revision.snapshot), live];
}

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

function getTypedField(snapshot: ExpenseSnapshot) {
  if (snapshot.splitMethod === "shares") return "shares";
  return snapshot.paidCurrencyCode === null
    ? "individualAmount"
    : "paidIndividualAmount";
}

function isSplitChanged(a: ExpenseSnapshot, b: ExpenseSnapshot): boolean {
  if (a.splitMethod !== b.splitMethod) return true;
  if (a.splitMethod === "equally") return false;
  if (a.paidCurrencyCode !== b.paidCurrencyCode) return false;
  const field = getTypedField(a);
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

function isAmountChanged(a: ExpenseSnapshot, b: ExpenseSnapshot): boolean {
  return (
    a.amount !== b.amount ||
    a.paidCurrencyCode !== b.paidCurrencyCode ||
    a.paidAmount !== b.paidAmount ||
    a.rate !== b.rate
  );
}

export function getChangedKinds(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
): ChangeKind[] {
  const changed: [ChangeKind, boolean][] = [
    ["amount", isAmountChanged(a, b)],
    ["split", isSplitChanged(a, b)],
    ["people", isPeopleChanged(a, b)],
    ["paidBy", a.paidByMemberId !== b.paidByMemberId],
    ["description", a.description !== b.description],
    ["activity", a.activityId !== b.activityId],
    ["date", a.date !== b.date],
  ];
  return changed.filter(([, isChanged]) => isChanged).map(([kind]) => kind);
}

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

interface PaidVersion {
  currency: Currency;
  amount: number;
  rate: number;
}

function getPaidVersion(snapshot: ExpenseSnapshot): PaidVersion | null {
  const { paidCurrencyCode, paidAmount, rate } = snapshot;
  if (paidCurrencyCode === null || paidAmount === null || rate === null)
    return null;
  const currency = CURRENCY_OPTIONS.find((c) => c.code === paidCurrencyCode);
  return currency ? { currency, amount: paidAmount, rate } : null;
}

function formatStoredRate(rate: number, trip: Currency): string {
  const decimals = String(rate).split(".")[1]?.length ?? 0;
  return formatDisplayAmount(rate, trip.symbol, decimals);
}

function formatRatePair(
  a: number,
  b: number,
  trip: Currency,
): [string, string] {
  const from = formatRateValue(a, trip);
  const to = formatRateValue(b, trip);
  if (from !== to || a === b) return [from, to];
  return [formatStoredRate(a, trip), formatStoredRate(b, trip)];
}

function toRateLine(from: string, to?: string): RateLine {
  return to === undefined
    ? { text: `Rate: ${from}`, accessibilityLabel: `Rate, ${from}` }
    : {
        text: `Rate: ${from} → ${to}`,
        accessibilityLabel: `Rate, ${from}, changed to ${to}`,
      };
}

export function getRateLine(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  trip: Currency,
): RateLine | null {
  const before = getPaidVersion(a);
  const after = getPaidVersion(b);
  if (!before || !after) {
    const only = before ?? after;
    return only ? toRateLine(formatRate(only.rate, only.currency, trip)) : null;
  }
  if (before.currency.code !== after.currency.code)
    return toRateLine(
      formatRate(before.rate, before.currency, trip),
      formatRate(after.rate, after.currency, trip),
    );
  if (before.rate === after.rate) return null;
  const [from, to] = formatRatePair(before.rate, after.rate, trip);
  return toRateLine(`${before.currency.symbol}1 = ${from}`, to);
}

function formatTypedAmount(snapshot: ExpenseSnapshot, trip: Currency): string {
  const paid = getPaidVersion(snapshot);
  return paid
    ? formatMoney(paid.amount, paid.currency)
    : formatMoney(snapshot.amount, trip);
}

function getAmountRow(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  currency: Currency,
): ChangeRow {
  const from = formatTypedAmount(a, currency);
  const to = formatTypedAmount(b, currency);
  const rateLine = getRateLine(a, b, currency);
  const row: AmountChangeRowData =
    from === to
      ? {
          kind: "amount",
          from: "",
          to: `${to}, unchanged`,
          fromLabel: "",
          toLabel: `${to}, unchanged`,
        }
      : { kind: "amount", from, to, fromLabel: from, toLabel: to };
  return rateLine === null ? row : { ...row, rateLine };
}

function getChangeRow(
  kind: ChangeKind,
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  context: ChangeContext,
): ChangeRow {
  const { members, snapshots, currency, now } = context;
  const textRow = (
    textKind: "description" | "activity" | "date",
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
      return getAmountRow(a, b, currency);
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

export function getChangeRows(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  context: ChangeContext,
): ChangeRow[] {
  return getChangedKinds(a, b).map((kind) => getChangeRow(kind, a, b, context));
}

function formatSigned(delta: number, currency: Currency): string {
  const sign = delta < 0 ? "−" : "+";
  return `${sign}${formatMoney(Math.abs(delta), currency)}`;
}

function getShare(
  snapshot: ExpenseSnapshot,
  memberId: string,
): number | undefined {
  return snapshot.splits.find((s) => s.memberId === memberId)?.individualAmount;
}

function getSharesSuffix(
  snapshot: ExpenseSnapshot,
  memberId: string,
): string | null {
  const row = snapshot.splits.find((s) => s.memberId === memberId);
  if (snapshot.splitMethod !== "shares" || !row) return null;
  return `· ${row.shares ?? 0} ${row.shares === 1 ? "share" : "shares"}`;
}

export function getShareRows(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  members: Member[],
  ownerId: string,
  currency: Currency,
  snapshots: ExpenseSnapshot[] = [a, b],
): ShareRow[] | null {
  const ids = new Set([...b.splits, ...a.splits].map((s) => s.memberId));
  const moves = [...ids].map((id) => {
    const before = getShare(a, id);
    const after = getShare(b, id);
    const delta = roundToDecimals(
      (after ?? 0) - (before ?? 0),
      currency.decimalDigits,
    );
    return { id, before, after, delta };
  });
  if (moves.every((move) => move.delta === 0)) return null;

  return moves.map(({ id, before, after, delta }): ShareRow => {
    const person = resolvePerson(id, members, snapshots);
    const from = before === undefined ? "—" : formatMoney(before, currency);
    const to = after === undefined ? "—" : formatMoney(after, currency);
    const badge =
      before === undefined ? "joined" : after === undefined ? "left" : null;
    const sharesSuffix = getSharesSuffix(b, id);
    const deltaText = delta === 0 ? "" : formatSigned(delta, currency);
    const isYou = id === ownerId;
    return {
      person,
      from,
      to,
      delta: deltaText,
      badge,
      sharesSuffix,
      isYou,
      tone: isYou && delta !== 0 ? (delta < 0 ? "get" : "owe") : null,
      accessibilityLabel: [
        person.name,
        sharesSuffix?.replace("· ", ""),
        badge ? capitalize(badge) : null,
        `${from === "—" ? "not in split" : from} → ${to === "—" ? "not in split" : to}`,
        deltaText,
      ]
        .filter(Boolean)
        .join(", "),
    };
  });
}

export function getPositionLine(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  ownerId: string,
  currency: Currency,
): ShareLine | null {
  const before = getShare(a, ownerId);
  const after = getShare(b, ownerId);
  if (after === undefined) {
    return before === undefined
      ? null
      : {
          kind: "out",
          text: "You're not in this split",
          amount: "",
          short: "Not in split",
        };
  }
  const delta = roundToDecimals(after - (before ?? 0), currency.decimalDigits);
  if (delta === 0) return null;
  const amount = formatMoney(Math.abs(delta), currency);
  const kind = delta < 0 ? "fell" : "rose";
  return {
    kind,
    text: `Your share ${kind}`,
    amount,
    short: `Share ${kind}`,
  };
}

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
  const ownerId = getOwnerId(members);

  const saves = revisions.map((revision, i): SaveRow => {
    const before = versions[i];
    const after = versions[i + 1];
    const kinds = getChangedKinds(before, after);
    const label = getSummaryLabel(kinds);
    const time = formatSaveTime(revision.createdAt, uses24h);
    const total = formatTotal(after);
    const position = getPositionLine(before, after, ownerId, currency);
    return {
      kind: "save",
      id: revision.id,
      summary: label.short,
      time,
      total,
      totalChanged: before.amount !== after.amount,
      quiet: isQuietSave(kinds),
      accessibilityLabel: [
        `${label.full} changed, ${time}, total ${total}`,
        position?.short,
      ]
        .filter(Boolean)
        .join(", "),
      changes: getChangeRows(before, after, context),
      shares: getShareRows(before, after, members, ownerId, currency, versions),
      position,
    };
  });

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
