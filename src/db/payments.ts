import { desc, eq } from "drizzle-orm";
import { randomUUID } from "expo-crypto";
import { transformPaymentRow } from "@/domain/transforms";
import { TPayment } from "@/types/TPayment";
import { db } from "./client";
import { NewPayment, payments } from "./schema";

export async function insertPayment(
  input: Omit<NewPayment, "id" | "createdAt">,
): Promise<TPayment> {
  const [row] = await db
    .insert(payments)
    .values({ ...input, id: randomUUID() })
    .returning();
  return transformPaymentRow(row);
}

export type UpdatePaymentResult =
  { kind: "updated"; payment: TPayment } | { kind: "not-found" };

export async function updatePayment(
  paymentId: string,
  input: Pick<NewPayment, "amount" | "method" | "note" | "date">,
): Promise<UpdatePaymentResult> {
  const [row] = await db
    .update(payments)
    .set(input)
    .where(eq(payments.id, paymentId))
    .returning();
  return row
    ? { kind: "updated", payment: transformPaymentRow(row) }
    : { kind: "not-found" }; // the payment was deleted while the sheet was open
}

export type DeletePaymentResult = { kind: "deleted" } | { kind: "not-found" };

export async function deletePayment(
  paymentId: string,
): Promise<DeletePaymentResult> {
  const deleted = await db
    .delete(payments)
    .where(eq(payments.id, paymentId))
    .returning({ id: payments.id }); // none when the id is already gone (Undo tapped twice)
  return deleted.length > 0 ? { kind: "deleted" } : { kind: "not-found" };
}

// Returns the query itself, so a screen can hand it to useLiveQuery
export function getPaymentsByTripId(tripId: string) {
  return db
    .select()
    .from(payments)
    .where(eq(payments.tripId, tripId))
    .orderBy(desc(payments.date), desc(payments.createdAt));
}
