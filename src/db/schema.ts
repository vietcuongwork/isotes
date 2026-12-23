import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const trips = sqliteTable("trips", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  currencyCode: text("currency_code").notNull(),
  createdAt: integer("created_at")
    .notNull()
    .default(sql`(unixepoch())`),
});

//NOTE - shape of a row you SELECT
export type TripRow = typeof trips.$inferSelect;
//NOTE - shape you pass to INSERT (id/defaults optional where applicable)
export type NewTrip = typeof trips.$inferInsert;

// When each trip was last opened, for the "Recently viewed" sort
export const tripVisits = sqliteTable("trip_visits", {
  tripId: text("trip_id")
    .primaryKey()
    .references(() => trips.id),
  // seconds, as trips.created_at
  lastOpenedAt: integer("last_opened_at").notNull(),
});

//NOTE - shape of a row you SELECT
export type TripVisitRow = typeof tripVisits.$inferSelect;

export const MEMBERS_TRIP_NAME_INDEX = "members_trip_name_unique";

export const members = sqliteTable(
  "members",
  {
    id: text("id").primaryKey(),
    tripId: text("trip_id")
      .notNull()
      .references(() => trips.id),
    name: text("name").notNull(),
    // true only for the member row auto-created when the trip is made — lets
    // UI/balance math find "you" without matching on name
    isOwner: integer("is_owner", { mode: "boolean" }).notNull().default(false),
    // key into colors.member/colors.memberInk (src/themes/color.js) — resolves
    // to a fixed fill/ink hex pair, assigned once at creation so it stays stable
    // regardless of other members being added/removed later
    // Keep this array's keys in sync with MemberColor (src/types/TExpense.ts)
    // by hand when either changes.
    memberColor: text("member_color", {
      enum: [
        "sand",
        "olive",
        "citron",
        "amber",
        "honey",
        "terracotta",
        "coral",
        "rose",
        "lilac",
        "periwinkle",
        "sky",
        "teal",
      ],
    }).notNull(),
    // the text inside the member's payment QR; isotes draws the code from it
    paymentQr: text("payment_qr"),
    createdAt: integer("created_at")
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    // trim + ASCII lower only; the sheet's rule is stricter (ADR 0019)
    uniqueIndex(MEMBERS_TRIP_NAME_INDEX).on(
      t.tripId,
      sql`lower(trim(${t.name}))`,
    ),
  ],
);

//NOTE - shape of a row you SELECT
export type MemberRow = typeof members.$inferSelect;
//NOTE - shape you pass to INSERT (id/defaults optional where applicable)
export type NewMember = typeof members.$inferInsert;

export const expenses = sqliteTable("expenses", {
  id: text("id").primaryKey(),
  tripId: text("trip_id")
    .notNull()
    .references(() => trips.id),
  paidByMemberId: text("paid_by_member_id")
    .notNull()
    .references(() => members.id),
  // dollars, not cents — matches parseAmountInput/formatAmountInput
  // (src/utils/currency.ts), which already work in float dollars throughout the app
  amount: real("amount").notNull(),
  description: text("description"),
  // matches an id in ACTIVITIES (src/domain/activities.ts) — app-level enum, not FK'd
  activityId: text("activity_id").notNull(),
  // dateId string — same format as flash-calendar's toDateId/parseDateId (src/utils/date.ts)
  date: text("date").notNull(),
  splitMethod: text("split_method", {
    enum: ["equally", "amounts", "shares"],
  }).notNull(),
  // The currency lens (ADR 0020): what was paid, when it wasn't the trip
  // currency. All three are set, or none. The code matches an id in
  // CURRENCY_OPTIONS (src/domain/currencies.ts), not FK'd (ADR 0001).
  paidCurrencyCode: text("paid_currency_code"),
  // in the paid currency, float units like `amount`
  paidAmount: real("paid_amount"),
  // trip-currency units per one paid unit, as typed
  rate: real("rate"),
  createdAt: integer("created_at")
    .notNull()
    .default(sql`(unixepoch())`),
});

//NOTE - shape of a row you SELECT
export type ExpenseRow = typeof expenses.$inferSelect;
//NOTE - shape you pass to INSERT (id/defaults optional where applicable)
export type NewExpense = typeof expenses.$inferInsert;

export const expenseSplits = sqliteTable("expense_splits", {
  id: text("id").primaryKey(),
  expenseId: text("expense_id")
    .notNull()
    .references(() => expenses.id),
  memberId: text("member_id")
    .notNull()
    .references(() => members.id),
  // this member's resolved dollar contribution — distinct f
  // rom expenses.amount (the expense's total)
  individualAmount: real("individual_amount").notNull(),
  // only set when the parent expense's splitMethod is "shares"; null otherwise
  shares: integer("shares"),
  // the typed amount in the paid currency; set only for a split by amounts on
  // an expense with a paid currency, null otherwise (ADR 0020)
  paidIndividualAmount: real("paid_individual_amount"),
});

//NOTE - shape of a row you SELECT
export type ExpenseSplitRow = typeof expenseSplits.$inferSelect;
//NOTE - shape you pass to INSERT (id/defaults optional where applicable)
export type NewExpenseSplit = typeof expenseSplits.$inferInsert;

export const expenseRevisions = sqliteTable(
  "expense_revisions",
  {
    id: text("id").primaryKey(),
    expenseId: text("expense_id")
      .notNull()
      .references(() => expenses.id),
    // milliseconds, set by the app, so two saves in one second stay ordered
    createdAt: integer("created_at").notNull(),
    snapshot: text("snapshot", { mode: "json" }).notNull(),
  },
  (t) => [index("expense_revisions_expense_id_idx").on(t.expenseId)],
);

//NOTE - shape of a row you SELECT
export type ExpenseRevisionRow = typeof expenseRevisions.$inferSelect;

// One row per photo on an expense, up to three (Feat_expense-photos_spec)
export const expensePhotos = sqliteTable(
  "expense_photos",
  {
    id: text("id").primaryKey(),
    expenseId: text("expense_id")
      .notNull()
      .references(() => expenses.id),
    // 0 to 2 within one expense; insert and close-up keep it dense, no unique index
    position: integer("position").notNull(),
    // name inside Paths.document/photos, never a path
    fileName: text("file_name").notNull(),
    createdAt: integer("created_at")
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("expense_photos_expense_id_idx").on(t.expenseId)],
);

//NOTE - shape of a row you SELECT
export type ExpensePhotoRow = typeof expensePhotos.$inferSelect;

// Money recorded as moved between two members (Feat_record-payment_spec)
export const payments = sqliteTable("payments", {
  id: text("id").primaryKey(),
  tripId: text("trip_id")
    .notNull()
    .references(() => trips.id),
  // payer
  fromMemberId: text("from_member_id")
    .notNull()
    .references(() => members.id),
  // payee
  toMemberId: text("to_member_id")
    .notNull()
    .references(() => members.id),
  // trip currency, float units like expenses.amount
  amount: real("amount").notNull(),
  method: text("method", { enum: ["cash", "bank", "other"] }).notNull(),
  note: text("note"),
  // dateId string, same format as expenses.date
  date: text("date").notNull(),
  createdAt: integer("created_at")
    .notNull()
    .default(sql`(unixepoch())`),
});

//NOTE - shape of a row you SELECT
export type PaymentRow = typeof payments.$inferSelect;
//NOTE - shape you pass to INSERT (id/defaults optional where applicable)
export type NewPayment = typeof payments.$inferInsert;

// One row per pair per date, never pruned (Feat_exchange-rates_spec)
export const exchangeRates = sqliteTable(
  "exchange_rates",
  {
    paidCurrencyCode: text("paid_currency_code").notNull(),
    tripCurrencyCode: text("trip_currency_code").notNull(),
    // YYYY-MM-DD the app asked for: the expense's date, capped at today
    date: text("date").notNull(),
    rate: real("rate").notNull(),
    // ms, for the 60-minute rule on today's row
    fetchedAt: integer("fetched_at").notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.paidCurrencyCode, t.tripCurrencyCode, t.date],
    }),
  ],
);

//NOTE - shape of a row you SELECT
export type ExchangeRateRow = typeof exchangeRates.$inferSelect;
//NOTE - shape you pass to INSERT
export type NewExchangeRate = typeof exchangeRates.$inferInsert;
