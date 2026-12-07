import { ACTIVITIES } from "@/domain/activities";
import { CURRENCY_OPTIONS } from "@/domain/currencies";
import { formatRate, formatRateValue } from "@/domain/currencyLens";
import { buildExpenseSnapshot } from "@/domain/expenseRevision";
import { getOwnerId } from "@/domain/memberHelpers";
import { getMemberNetForExpense } from "@/domain/tripBalance";
import { getDisplayName } from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member, MemberColor, SplitMethod } from "@/types/TExpense";
import { ExpenseRevision, ExpenseSnapshot } from "@/types/TExpenseRevision";
import { formatDisplayAmount, roundToDecimals } from "@/utils/currency";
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
  // Null when no share moved, and when nothing moved for you
  shares: ShareRow[] | null;
  position: PositionLine | null;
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
      // Empty when the total didn't move; `to` then reads "¥3,240, unchanged"
      from: string;
      to: string;
      fromLabel: string;
      toLabel: string;
      // What moved under a currency lens: "€20.00 · €1 = ¥162.0 → ¥165.5"
      cause?: string;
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

// "get": the save moved money toward you; "owe": away from you
export type MoneyTone = "get" | "owe";

export interface ShareRow {
  person: PersonView;
  from: string;
  to: string;
  // Empty when this person's share didn't move
  delta: string;
  badge: "joined" | "left" | null;
  sharesSuffix: string | null;
  isYou: boolean;
  tone: MoneyTone | null;
  accessibilityLabel: string;
}

export interface PositionLine {
  text: string;
  // The part of `text` shown in bold; empty when even
  amount: string;
  tone: MoneyTone;
  // The closed row's wording
  short: string;
}

// The kinds shown as plain old and new text
export type TextChangeRow = Extract<ChangeRow, { fromLabel: string }>;
export type AmountChangeRowData = Extract<ChangeRow, { kind: "amount" }>;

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

// The typed value a split method compares: under a lens, the amounts typed in
// the paid currency, so a new rate alone never moves the split
function getTypedField(snapshot: ExpenseSnapshot) {
  if (snapshot.splitMethod === "shares") return "shares";
  return snapshot.paidCurrencyCode === null
    ? "individualAmount"
    : "paidIndividualAmount";
}

// A new method, or the same method with a typed value changed for someone in both.
// "equally" has no typed value: a new total or new people already name their own kind.
// Across two paid currencies the typed values can't be compared, so only the method counts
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

// The total, or what it was typed as: currency, paid amount and rate are part
// of the amount kind (spec, Edit history)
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

interface PaidVersion {
  currency: Currency;
  amount: number;
  rate: number;
}

// The version's lens; null in the trip currency, or for a code the app no longer knows
function getPaidVersion(snapshot: ExpenseSnapshot): PaidVersion | null {
  const { paidCurrencyCode, paidAmount, rate } = snapshot;
  if (paidCurrencyCode === null || paidAmount === null || rate === null)
    return null;
  const currency = CURRENCY_OPTIONS.find((c) => c.code === paidCurrencyCode);
  return currency ? { currency, amount: paidAmount, rate } : null;
}

// A rate as typed, every stored decimal: 162 → "¥162", 162.001 → "¥162.001"
function formatStoredRate(rate: number, trip: Currency): string {
  const decimals = String(rate).split(".")[1]?.length ?? 0;
  return formatDisplayAmount(rate, trip.symbol, decimals);
}

// The two trip sides of a rate change, as stored when the 4-digit forms match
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

// The Amount row's second line: what moved under a currency lens. Null when
// neither version was paid in another currency (spec, Edit history)
export function getAmountCause(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  trip: Currency,
): string | null {
  const before = getPaidVersion(a);
  const after = getPaidVersion(b);
  const paidMoney = (paid: PaidVersion) =>
    formatMoney(paid.amount, paid.currency);
  if (!before)
    return after
      ? `Paid in ${trip.name} → ${paidMoney(after)} at ${formatRateValue(after.rate, trip)}`
      : null;
  if (!after)
    return `${paidMoney(before)} at ${formatRateValue(before.rate, trip)} → Paid in ${trip.name}`;

  const [rateFrom, rateTo] = formatRatePair(before.rate, after.rate, trip);
  if (before.currency.code !== after.currency.code)
    return `${paidMoney(before)} → ${paidMoney(after)} · rate ${rateFrom} → ${rateTo}`;
  const amountMoved = before.amount !== after.amount;
  const rateMoved = before.rate !== after.rate;
  if (amountMoved && rateMoved)
    return `${paidMoney(before)} → ${paidMoney(after)} · ${rateFrom} → ${rateTo}`;
  if (amountMoved)
    return `${paidMoney(before)} → ${paidMoney(after)} · ${formatRate(after.rate, after.currency, trip)}`;
  const rateBefore = `${before.currency.symbol}1 = ${rateFrom}`;
  if (rateMoved) return `${paidMoney(before)} · ${rateBefore} → ${rateTo}`;
  return `${paidMoney(before)} · ${rateBefore}`;
}

// The total before → after, or once when only what it was typed as moved
function getAmountRow(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  currency: Currency,
): ChangeRow {
  const cause = getAmountCause(a, b, currency);
  const from = formatMoney(a.amount, currency);
  const to = formatMoney(b.amount, currency);
  const row: AmountChangeRowData =
    a.amount === b.amount
      ? {
          kind: "amount",
          from: "",
          to: `${to}, unchanged`,
          fromLabel: "",
          toLabel: `${to}, unchanged`,
        }
      : { kind: "amount", from, to, fromLabel: from, toLabel: to };
  return cause === null ? row : { ...row, cause };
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

// One row per changed field, in the summary order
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

// "· 2 shares", only when the newer version splits by shares
function getSharesSuffix(
  snapshot: ExpenseSnapshot,
  memberId: string,
): string | null {
  const row = snapshot.splits.find((s) => s.memberId === memberId);
  if (snapshot.splitMethod !== "shares" || !row) return null;
  return `· ${row.shares ?? 0} ${row.shares === 1 ? "share" : "shares"}`;
}

// The newer split's order, then who left. Null when no share moved
export function getShareRows(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  members: Member[],
  ownerId: string,
  currency: Currency,
  // Where a deleted member's name comes from, oldest first
  snapshots: ExpenseSnapshot[] = [a, b],
): ShareRow[] | null {
  const ids = new Set([...b.splits, ...a.splits].map((s) => s.memberId));
  const moves = [...ids].map((id) => {
    const before = getShare(a, id);
    const after = getShare(b, id);
    // Stored amounts are floats, so the difference is rounded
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
        `${from} → ${to}`,
        badge ? "not in split" : null,
        deltaText,
      ]
        .filter(Boolean)
        .join(", "),
    };
  });
}

// Your share's move, when you neither paid nor handed over paying
function getShareMoveLine(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  ownerId: string,
  currency: Currency,
): PositionLine | null {
  const delta = roundToDecimals(
    (getShare(b, ownerId) ?? 0) - (getShare(a, ownerId) ?? 0),
    currency.decimalDigits,
  );
  if (delta === 0) return null;
  const amount = formatMoney(Math.abs(delta), currency);
  return {
    text: `Your share ${delta < 0 ? "fell" : "rose"} ${amount}`,
    amount,
    tone: delta < 0 ? "get" : "owe",
    short: `${formatSigned(delta, currency)} your share`,
  };
}

// Your position after the save
function getNetLine(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  ownerId: string,
  currency: Currency,
): PositionLine | null {
  const netOf = (version: ExpenseSnapshot) =>
    roundToDecimals(
      getMemberNetForExpense(version, version.splits, ownerId),
      currency.decimalDigits,
    );
  const before = netOf(a);
  const after = netOf(b);
  if (before === after) return null;

  const tone: MoneyTone = after > before ? "get" : "owe";
  if (after === 0)
    return {
      text: "You're even on this expense",
      amount: "",
      tone,
      short: "even",
    };
  const amount = formatMoney(Math.abs(after), currency);
  return {
    text: `${after > 0 ? "You're now owed" : "You now owe"} ${amount}`,
    amount,
    tone,
    short: `${formatSigned(after, currency)} ${after > 0 ? "you're owed" : "you owe"}`,
  };
}

export function getPositionLine(
  a: ExpenseSnapshot,
  b: ExpenseSnapshot,
  ownerId: string,
  currency: Currency,
): PositionLine | null {
  const youStayedOut =
    a.paidByMemberId === b.paidByMemberId && b.paidByMemberId !== ownerId;
  const getLine = youStayedOut ? getShareMoveLine : getNetLine;
  return getLine(a, b, ownerId, currency);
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
