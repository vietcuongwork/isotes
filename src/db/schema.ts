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

export type TripRow = typeof trips.$inferSelect;
export type NewTrip = typeof trips.$inferInsert;

export const tripVisits = sqliteTable("trip_visits", {
  tripId: text("trip_id")
    .primaryKey()
    .references(() => trips.id),
  lastOpenedAt: integer("last_opened_at").notNull(),
});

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
    isOwner: integer("is_owner", { mode: "boolean" }).notNull().default(false),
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
    paymentQr: text("payment_qr"),
    createdAt: integer("created_at")
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex(MEMBERS_TRIP_NAME_INDEX).on(
      t.tripId,
      sql`lower(trim(${t.name}))`,
    ),
  ],
);

export type MemberRow = typeof members.$inferSelect;
export type NewMember = typeof members.$inferInsert;

export const expenses = sqliteTable("expenses", {
  id: text("id").primaryKey(),
  tripId: text("trip_id")
    .notNull()
    .references(() => trips.id),
  paidByMemberId: text("paid_by_member_id")
    .notNull()
    .references(() => members.id),
  amount: real("amount").notNull(),
  description: text("description"),
  activityId: text("activity_id").notNull(),
  date: text("date").notNull(),
  splitMethod: text("split_method", {
    enum: ["equally", "amounts", "shares"],
  }).notNull(),
  paidCurrencyCode: text("paid_currency_code"),
  paidAmount: real("paid_amount"),
  rate: real("rate"),
  createdAt: integer("created_at")
    .notNull()
    .default(sql`(unixepoch())`),
});

export type ExpenseRow = typeof expenses.$inferSelect;
export type NewExpense = typeof expenses.$inferInsert;

export const expenseSplits = sqliteTable("expense_splits", {
  id: text("id").primaryKey(),
  expenseId: text("expense_id")
    .notNull()
    .references(() => expenses.id),
  memberId: text("member_id")
    .notNull()
    .references(() => members.id),
  individualAmount: real("individual_amount").notNull(),
  shares: integer("shares"),
  paidIndividualAmount: real("paid_individual_amount"),
});

export type ExpenseSplitRow = typeof expenseSplits.$inferSelect;
export type NewExpenseSplit = typeof expenseSplits.$inferInsert;

export const expenseRevisions = sqliteTable(
  "expense_revisions",
  {
    id: text("id").primaryKey(),
    expenseId: text("expense_id")
      .notNull()
      .references(() => expenses.id),
    createdAt: integer("created_at").notNull(),
    snapshot: text("snapshot", { mode: "json" }).notNull(),
  },
  (t) => [index("expense_revisions_expense_id_idx").on(t.expenseId)],
);

export type ExpenseRevisionRow = typeof expenseRevisions.$inferSelect;

export const expensePhotos = sqliteTable(
  "expense_photos",
  {
    id: text("id").primaryKey(),
    expenseId: text("expense_id")
      .notNull()
      .references(() => expenses.id),
    position: integer("position").notNull(),
    fileName: text("file_name").notNull(),
    createdAt: integer("created_at")
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("expense_photos_expense_id_idx").on(t.expenseId)],
);

export type ExpensePhotoRow = typeof expensePhotos.$inferSelect;

export const payments = sqliteTable("payments", {
  id: text("id").primaryKey(),
  tripId: text("trip_id")
    .notNull()
    .references(() => trips.id),
  fromMemberId: text("from_member_id")
    .notNull()
    .references(() => members.id),
  toMemberId: text("to_member_id")
    .notNull()
    .references(() => members.id),
  amount: real("amount").notNull(),
  method: text("method", { enum: ["cash", "bank", "other"] }).notNull(),
  note: text("note"),
  date: text("date").notNull(),
  createdAt: integer("created_at")
    .notNull()
    .default(sql`(unixepoch())`),
});

export type PaymentRow = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;

export const exchangeRates = sqliteTable(
  "exchange_rates",
  {
    paidCurrencyCode: text("paid_currency_code").notNull(),
    tripCurrencyCode: text("trip_currency_code").notNull(),
    date: text("date").notNull(),
    rate: real("rate").notNull(),
    fetchedAt: integer("fetched_at").notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.paidCurrencyCode, t.tripCurrencyCode, t.date],
    }),
  ],
);

export type ExchangeRateRow = typeof exchangeRates.$inferSelect;
export type NewExchangeRate = typeof exchangeRates.$inferInsert;
