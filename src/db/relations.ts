import { relations } from "drizzle-orm";
import {
  expenseRevisions,
  expenses,
  expenseSplits,
  members,
  payments,
  trips,
  tripVisits,
} from "./schema";

export const tripsRelations = relations(trips, ({ one, many }) => ({
  members: many(members),
  expenses: many(expenses),
  payments: many(payments),
  visit: one(tripVisits, {
    fields: [trips.id],
    references: [tripVisits.tripId],
  }),
}));

// many(payments) on trips infers its keys from this one()
export const paymentsRelations = relations(payments, ({ one }) => ({
  trip: one(trips, {
    fields: [payments.tripId],
    references: [trips.id],
  }),
}));

export const membersRelations = relations(members, ({ one, many }) => ({
  trip: one(trips, {
    fields: [members.tripId],
    references: [trips.id],
  }),
  expensesPaid: many(expenses),
  splits: many(expenseSplits),
}));

export const expensesRelations = relations(expenses, ({ one, many }) => ({
  trip: one(trips, {
    fields: [expenses.tripId],
    references: [trips.id],
  }),
  paidBy: one(members, {
    fields: [expenses.paidByMemberId],
    references: [members.id],
  }),
  splits: many(expenseSplits),
  revisions: many(expenseRevisions),
}));

export const expenseSplitsRelations = relations(expenseSplits, ({ one }) => ({
  expense: one(expenses, {
    fields: [expenseSplits.expenseId],
    references: [expenses.id],
  }),
  member: one(members, {
    fields: [expenseSplits.memberId],
    references: [members.id],
  }),
}));

export const expenseRevisionsRelations = relations(
  expenseRevisions,
  ({ one }) => ({
    expense: one(expenses, {
      fields: [expenseRevisions.expenseId],
      references: [expenses.id],
    }),
  }),
);
