import { sortOwnerFirst } from "@/domain/memberHelpers";
import { getPaymentHistory } from "@/domain/paymentHistory";
import {
  getPaymentHistoryView,
  PaymentHistoryView,
} from "@/domain/paymentHistoryView";
import { getMemberNetForTrip, MemberNet } from "@/domain/tripBalance";
import { formatExpenseCount } from "@/domain/tripFormat";
import { settleUp } from "@/features/balance/helpers/settleUp";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
import { TPayment, TransferRow } from "@/types/TPayment";
import { formatDisplayAmount, roundToDecimals } from "@/utils/currency";

export type NetChip = { tone: "get" | "owe"; text: string };
export const BAR_HALF_WIDTH = 32; // board: 64 wide, the center line at 32
export const MIN_BAR_WIDTH = 4; // a small nonzero net still shows (planning)

export type PersonBalanceRow = {
  member: Member;
  tone: "get" | "owe" | "square";
  amount: string; // "+¥1,500" | "−¥1,500" | "¥0"
  word: "gets back" | "owes" | "square";
  barWidth: number; // 0 when square
  label: string; // "Linh, owes ¥1,500" | "You, gets back ¥1,500" | "Mai, square"
  detail: string; // "Paid ¥3,000 · share ¥1,000 · sent ¥500"
  history: PaymentHistoryView;
  canRecord: boolean; // tone owe: the open row offers "Record a payment"
};
export type BalanceBody =
  | { kind: "oneMember" }
  | { kind: "noExpenses" }
  | { kind: "allSquare"; foldedLabel: string; paymentCount: number } // "3 people, all square"
  | { kind: "balances" };
export type BalanceView = {
  subtitle: string; // "¥96,000 across 14 expenses" | "No expenses yet"
  chip: NetChip | null; // "You get back ¥12,300" | "You owe ¥2,100" | null when square
  transfers: TransferRow[];
  people: PersonBalanceRow[];
  body: BalanceBody;
  nets: MemberNet[]; // unrounded, People tab order; the payment sheet's clearing check
};

export function getBalanceView(input: {
  members: Member[];
  expenses: Expense[];
  currency: Currency;
  payments: TPayment[];
  now: Date;
}): BalanceView {
  const { expenses, currency, payments, now } = input;
  const { symbol, decimalDigits } = currency;
  const money = (amount: number) =>
    formatDisplayAmount(amount, symbol, decimalDigits);

  // People tab order, so settleUp's ties go to You first
  const members = sortOwnerFirst(input.members);
  const nets = members.map((m) => ({
    memberId: m.id,
    net: getMemberNetForTrip(expenses, m.id, payments),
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
        amountValue: t.amount,
      },
    ];
  });

  const people = getPersonRows({
    members,
    nets,
    expenses,
    payments,
    currency,
    now,
    money,
  });

  const body = getBody({
    memberCount: members.length,
    expenseCount: expenses.length,
    paymentCount: payments.length,
    people,
  });

  return { subtitle, chip, transfers, people, body, nets };
}

// Which state the screen draws below the header
function getBody(input: {
  memberCount: number;
  expenseCount: number;
  paymentCount: number;
  people: PersonBalanceRow[];
}): BalanceBody {
  const { memberCount, expenseCount, paymentCount, people } = input;
  if (memberCount < 2) return { kind: "oneMember" };
  // A payments-only net still shows (Autopilot decisions)
  if (expenseCount === 0 && paymentCount === 0) return { kind: "noExpenses" };
  if (people.every((p) => p.tone === "square"))
    return {
      kind: "allSquare",
      foldedLabel: `${memberCount} people, all square`,
      paymentCount,
    };
  return { kind: "balances" };
}

// The open row's member, or null once that member has no row (removed)
export function getOpenMemberId(
  rows: PersonBalanceRow[],
  openId: string | null,
): string | null {
  return rows.some((r) => r.member.id === openId) ? openId : null;
}

// One row per person in People tab order; bars scale to the largest net
function getPersonRows(input: {
  members: Member[];
  nets: { memberId: string; net: number }[];
  expenses: Expense[];
  payments: TPayment[];
  currency: Currency;
  now: Date;
  money: (amount: number) => string;
}): PersonBalanceRow[] {
  const { members, nets, expenses, payments, currency, now, money } = input;
  const { decimalDigits } = currency;
  const rounded = nets.map((n) => roundToDecimals(n.net, decimalDigits));
  const largest = Math.max(0, ...rounded.map(Math.abs));

  return members.map((member, i) => {
    const net = rounded[i];
    const history = getPaymentHistoryView({
      history: getPaymentHistory({
        expenses,
        payments,
        memberId: member.id,
        decimalDigits,
      }),
      members,
      currency,
      now,
    });
    const detail = getPaidAndShare(member, expenses, money) + history.sentGot;
    if (net === 0) {
      return {
        member,
        tone: "square",
        amount: money(0),
        word: "square",
        barWidth: 0,
        label: `${member.name}, square`,
        detail,
        history,
        canRecord: false,
      };
    }
    const abs = money(Math.abs(net));
    const barWidth = Math.max(
      MIN_BAR_WIDTH,
      Math.round((BAR_HALF_WIDTH * Math.abs(net)) / largest),
    );
    const word = net > 0 ? "gets back" : "owes";
    return {
      member,
      tone: net > 0 ? "get" : "owe",
      amount: (net > 0 ? "+" : "−") + abs,
      word,
      barWidth,
      label: `${member.name}, ${word} ${abs}`,
      detail,
      history,
      canRecord: net < 0,
    };
  });
}

// "Paid ¥3,000 · share ¥1,000": what they paid out, and their split rows
function getPaidAndShare(
  member: Member,
  expenses: Expense[],
  money: (amount: number) => string,
): string {
  let paid = 0;
  let share = 0;
  for (const e of expenses) {
    if (e.paidByMemberId === member.id) paid += e.amount;
    for (const s of e.splits) {
      if (s.memberId === member.id) share += s.individualAmount;
    }
  }
  return `Paid ${money(paid)} · share ${money(share)}`;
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
