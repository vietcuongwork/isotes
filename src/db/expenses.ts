import {
  buildExpenseSnapshot,
  isSnapshotChanged,
} from "@/domain/expenseRevision";
import { desc, eq, inArray } from "drizzle-orm";
import { randomUUID } from "expo-crypto";
import { db } from "./client";
import {
  expensePhotos,
  expenseRevisions,
  expenses,
  expenseSplits,
  members,
  NewExpense,
  NewExpenseSplit,
} from "./schema";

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

export type DeleteExpenseResult =
  { kind: "deleted"; photoFileNames: string[] } | { kind: "not-found" };

// The callback is synchronous so both drivers run it between begin and commit
export async function deleteExpense(
  expenseId: string,
): Promise<DeleteExpenseResult> {
  return db.transaction((tx) => {
    // The caller deletes these files after the commit
    const photoFileNames = tx
      .delete(expensePhotos)
      .where(eq(expensePhotos.expenseId, expenseId))
      .returning({ fileName: expensePhotos.fileName })
      .all()
      .map((row) => row.fileName);
    tx.delete(expenseRevisions)
      .where(eq(expenseRevisions.expenseId, expenseId))
      .run();
    tx.delete(expenseSplits)
      .where(eq(expenseSplits.expenseId, expenseId))
      .run();
    const deleted = tx
      .delete(expenses)
      .where(eq(expenses.id, expenseId))
      .returning({ id: expenses.id })
      .all(); // none when the id is already gone
    return deleted.length > 0
      ? ({ kind: "deleted", photoFileNames } as const)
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
  | "paidCurrencyCode"
  | "paidAmount"
  | "rate"
>;

// The callback is synchronous so both drivers run it between begin and commit
export async function updateExpenseWithSplits(
  expenseId: string,
  data: ExpenseUpdate,
  splits: Omit<NewExpenseSplit, "id" | "expenseId">[],
): Promise<UpdateExpenseResult> {
  return db.transaction((tx) => {
    const [row] = tx
      .select()
      .from(expenses)
      .where(eq(expenses.id, expenseId))
      .all();
    if (!row) return { kind: "not-found" } as const;

    // The before-copy, written only when this save changes something
    const oldSplits = tx
      .select()
      .from(expenseSplits)
      .where(eq(expenseSplits.expenseId, expenseId))
      .all();
    const people = tx
      .select()
      .from(members)
      .where(
        inArray(members.id, [
          row.paidByMemberId,
          ...oldSplits.map((split) => split.memberId),
        ]),
      )
      .all();
    const before = buildExpenseSnapshot(row, oldSplits, people);
    // An omitted description is left as stored by the update below
    const after = buildExpenseSnapshot(
      {
        ...data,
        description:
          data.description === undefined ? row.description : data.description,
      },
      splits,
      [],
    );
    if (isSnapshotChanged(before, after)) {
      tx.insert(expenseRevisions)
        .values({
          id: randomUUID(),
          expenseId,
          createdAt: Date.now(),
          snapshot: before,
        })
        .run();
    }

    tx.update(expenses).set(data).where(eq(expenses.id, expenseId)).run();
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
