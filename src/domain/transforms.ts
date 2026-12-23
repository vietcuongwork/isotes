import {
  ExchangeRateRow,
  ExpensePhotoRow,
  ExpenseRevisionRow,
  ExpenseRow,
  ExpenseSplitRow,
  MemberRow,
  PaymentRow,
  TripRow,
  TripVisitRow,
} from "@/db/schema";
import { ACTIVITIES } from "@/domain/activities";
import { CURRENCY_OPTIONS, US_DOLLAR } from "@/domain/currencies";
import { Trip } from "@/types/TCreateTrip";
import { ExchangeRate } from "@/types/TExchangeRate";
import { Expense, ExpensePaid, Member } from "@/types/TExpense";
import { ExpensePhoto } from "@/types/TExpensePhoto";
import {
  ExpenseRevision,
  expenseSnapshotSchema,
} from "@/types/TExpenseRevision";
import { TPayment } from "@/types/TPayment";

export const transformTripRow = (row: TripRow): Trip => {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    currency:
      CURRENCY_OPTIONS.find((c) => c.code === row.currencyCode) ?? US_DOLLAR,
    createdAt: row.createdAt,
  };
};

export const transformMemberRow = (row: MemberRow): Member => {
  return {
    id: row.id,
    tripId: row.tripId,
    name: row.name,
    isOwner: row.isOwner,
    memberColor: row.memberColor,
    paymentQr: row.paymentQr,
    createdAt: row.createdAt,
  };
};

// All three paid columns set → the lens. An unknown code keeps `amount`, which
// is already in the trip currency, and drops the lens.
function transformPaid(row: ExpenseRow): ExpensePaid | null {
  if (
    row.paidCurrencyCode === null ||
    row.paidAmount === null ||
    row.rate === null
  ) {
    return null;
  }
  const currency = CURRENCY_OPTIONS.find(
    (c) => c.code === row.paidCurrencyCode,
  );
  if (!currency) {
    if (__DEV__) {
      console.warn(
        "[transforms] unknown paid currency",
        row.id,
        row.paidCurrencyCode,
      );
    }
    return null;
  }
  return { currency, amount: row.paidAmount, rate: row.rate };
}

export function transformExpenseRow(
  row: ExpenseRow & { splits: ExpenseSplitRow[] },
): Expense {
  return {
    id: row.id,
    tripId: row.tripId,
    paidByMemberId: row.paidByMemberId,
    amount: row.amount,
    description: row.description ?? "",
    // activityId is an untyped text() column (design_decisions.md, "Source of
    // truth for shared concepts..."), so a stale/typo'd id falls back to the
    // last ACTIVITIES entry ("other") rather than throwing.
    activity:
      ACTIVITIES.find((activity) => activity.id === row.activityId) ??
      ACTIVITIES[ACTIVITIES.length - 1],
    date: row.date,
    splitMethod: row.splitMethod,
    createdAt: row.createdAt,
    splits: row.splits,
    paid: transformPaid(row),
  };
}

// null for a snapshot the app can't read; callers drop those
export function transformExpenseRevisionRow(
  row: ExpenseRevisionRow,
): ExpenseRevision | null {
  const parsed = expenseSnapshotSchema.safeParse(row.snapshot);
  if (!parsed.success) {
    if (__DEV__) console.warn("[transforms] bad revision snapshot", row.id);
    return null;
  }
  return {
    id: row.id,
    expenseId: row.expenseId,
    createdAt: row.createdAt,
    snapshot: parsed.data,
  };
}

export function transformExpensePhotoRow(row: ExpensePhotoRow): ExpensePhoto {
  return {
    id: row.id,
    expenseId: row.expenseId,
    position: row.position,
    fileName: row.fileName,
  };
}

export function transformPaymentRow(row: PaymentRow): TPayment {
  return {
    id: row.id,
    tripId: row.tripId,
    fromMemberId: row.fromMemberId,
    toMemberId: row.toMemberId,
    amount: row.amount,
    method: row.method,
    note: row.note,
    date: row.date,
    createdAt: row.createdAt,
  };
}

// One row of getTripsWithRelations(), with its members and expenses
export function transformTripWithRelationsRow(
  row: TripRow & {
    members: MemberRow[];
    expenses: (ExpenseRow & { splits: ExpenseSplitRow[] })[];
    payments: PaymentRow[];
    // drizzle types this one() as never null; a trip never opened reads null
    visit: TripVisitRow | null;
  },
): {
  trip: Trip;
  members: Member[];
  expenses: Expense[];
  payments: TPayment[];
  lastOpenedAt: number | null;
} {
  return {
    trip: transformTripRow(row),
    members: row.members.map(transformMemberRow),
    expenses: row.expenses.map(transformExpenseRow),
    payments: row.payments.map(transformPaymentRow),
    lastOpenedAt: row.visit?.lastOpenedAt ?? null,
  };
}

export function transformExchangeRateRow(row: ExchangeRateRow): ExchangeRate {
  return { date: row.date, rate: row.rate, fetchedAt: row.fetchedAt };
}
