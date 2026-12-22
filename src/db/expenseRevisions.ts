import { asc, count, eq, max, sql } from "drizzle-orm";
import { db } from "./client";
import { expenseRevisions, expenses } from "./schema";

export function getRevisionsByExpenseId(expenseId: string) {
  return db
    .select()
    .from(expenseRevisions)
    .where(eq(expenseRevisions.expenseId, expenseId))
    .orderBy(asc(expenseRevisions.createdAt), sql`rowid`);
}

export function getRevisionCountsByTripId(tripId: string) {
  return db
    .select({
      expenseId: expenseRevisions.expenseId,
      count: count(),
      lastAt: max(expenseRevisions.createdAt),
    })
    .from(expenseRevisions)
    .innerJoin(expenses, eq(expenses.id, expenseRevisions.expenseId))
    .where(eq(expenses.tripId, tripId))
    .groupBy(expenseRevisions.expenseId);
}
