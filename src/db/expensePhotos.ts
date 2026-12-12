import { and, asc, count, eq } from "drizzle-orm";
import { db } from "./client";
import { expensePhotos, expenses } from "./schema";

export const MAX_PHOTOS_PER_EXPENSE = 3;

export type InsertExpensePhotoResult =
  | { kind: "added"; position: number }
  | { kind: "full" }
  | { kind: "not-found" };

// Adds a photo at the next free position. The callback is synchronous so both
// drivers run it between begin and commit
export async function insertExpensePhoto(input: {
  id: string;
  expenseId: string;
  fileName: string;
}): Promise<InsertExpensePhotoResult> {
  return db.transaction((tx) => {
    const expense = tx
      .select({ id: expenses.id })
      .from(expenses)
      .where(eq(expenses.id, input.expenseId))
      .get();
    if (!expense) return { kind: "not-found" };

    const existing = tx
      .select({ n: count() })
      .from(expensePhotos)
      .where(eq(expensePhotos.expenseId, input.expenseId))
      .get();
    const position = existing?.n ?? 0;
    if (position >= MAX_PHOTOS_PER_EXPENSE) return { kind: "full" };

    tx.insert(expensePhotos)
      .values({
        id: input.id,
        expenseId: input.expenseId,
        position,
        fileName: input.fileName,
      })
      .run();
    return { kind: "added", position };
  });
}

// FROM is expense_photos, so a live query of this re-runs on photo writes only (ADR 0005)
export function getPhotosByTripId(tripId: string) {
  return db
    .select({
      id: expensePhotos.id,
      expenseId: expensePhotos.expenseId,
      position: expensePhotos.position,
      fileName: expensePhotos.fileName,
      createdAt: expensePhotos.createdAt,
    })
    .from(expensePhotos)
    .innerJoin(expenses, eq(expenses.id, expensePhotos.expenseId))
    .where(eq(expenses.tripId, tripId))
    .orderBy(asc(expensePhotos.expenseId), asc(expensePhotos.position));
}

export type RemoveExpensePhotoResult =
  { kind: "removed"; fileName: string } | { kind: "not-found" };

// Deletes one photo row and closes up the positions to 0..n-2. The caller
// deletes the file after this commits
export async function removeExpensePhoto(
  id: string,
): Promise<RemoveExpensePhotoResult> {
  return db.transaction((tx) => {
    const row = tx
      .select()
      .from(expensePhotos)
      .where(eq(expensePhotos.id, id))
      .get();
    if (!row) return { kind: "not-found" };

    tx.delete(expensePhotos).where(eq(expensePhotos.id, id)).run();
    const rest = tx
      .select({ id: expensePhotos.id, position: expensePhotos.position })
      .from(expensePhotos)
      .where(eq(expensePhotos.expenseId, row.expenseId))
      .orderBy(asc(expensePhotos.position))
      .all();
    rest.forEach((photo, i) => {
      if (photo.position === i) return;
      tx.update(expensePhotos)
        .set({ position: i })
        .where(
          and(
            eq(expensePhotos.id, photo.id),
            eq(expensePhotos.expenseId, row.expenseId),
          ),
        )
        .run();
    });
    return { kind: "removed", fileName: row.fileName };
  });
}

// Every file name any row names, for the launch sweep
export async function getAllPhotoFileNames(): Promise<string[]> {
  const rows = await db
    .select({ fileName: expensePhotos.fileName })
    .from(expensePhotos);
  return rows.map((row) => row.fileName);
}
