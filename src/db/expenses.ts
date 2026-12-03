import { desc, eq } from "drizzle-orm";
import { randomUUID } from "expo-crypto";
import { db } from "./client";
import { expenses, expenseSplits, NewExpense, NewExpenseSplit } from "./schema";

export async function insertExpenseWithSplits(
  data: Omit<NewExpense, "id">,
  splits: Omit<NewExpenseSplit, "id" | "expenseId">[],
) {
  const expenseId = randomUUID();

  // The callback is synchronous so both drivers run it between begin and commit
  db.transaction((tx) => {
    tx.insert(expenses)
      .values({ ...data, id: expenseId })
      .run();
    tx.insert(expenseSplits)
      .values(
        splits.map((split) => ({ ...split, id: randomUUID(), expenseId })),
      )
      .run();
  });

  return expenseId;
}

export function getExpensesByTripId(tripId: string) {
  return db.query.expenses.findMany({
    where: eq(expenses.tripId, tripId),
    with: { splits: true },
    orderBy: [desc(expenses.date), desc(expenses.createdAt)],
  });
}

export type DeleteExpenseResult = { kind: "deleted" } | { kind: "not-found" };

// The callback is synchronous so both drivers run it between begin and commit
export async function deleteExpense(
  expenseId: string,
): Promise<DeleteExpenseResult> {
  return db.transaction((tx) => {
    tx.delete(expenseSplits)
      .where(eq(expenseSplits.expenseId, expenseId))
      .run();
    const deleted = tx
      .delete(expenses)
      .where(eq(expenses.id, expenseId))
      .returning({ id: expenses.id })
      .all(); // none when the id is already gone
    return deleted.length > 0
      ? ({ kind: "deleted" } as const)
      : ({ kind: "not-found" } as const);
  });
}

export type UpdateExpenseResult = { kind: "updated" } | { kind: "not-found" };

export type ExpenseUpdate = Pick<
  NewExpense,
  | "paidByMemberId"
  | "amount"
  | "description"
  | "activityId"
  | "date"
  | "splitMethod"
>;

// The callback is synchronous so both drivers run it between begin and commit
export async function updateExpenseWithSplits(
  expenseId: string,
  data: ExpenseUpdate,
  splits: Omit<NewExpenseSplit, "id" | "expenseId">[],
): Promise<UpdateExpenseResult> {
  return db.transaction((tx) => {
    const updated = tx
      .update(expenses)
      .set(data)
      .where(eq(expenses.id, expenseId))
      .returning({ id: expenses.id })
      .all();
    if (updated.length === 0) return { kind: "not-found" } as const;
    tx.delete(expenseSplits)
      .where(eq(expenseSplits.expenseId, expenseId))
      .run();
    tx.insert(expenseSplits)
      .values(
        splits.map((split) => ({ ...split, id: randomUUID(), expenseId })),
      )
      .run();
    return { kind: "updated" } as const;
  });
}
