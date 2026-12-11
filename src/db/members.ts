import { eq } from "drizzle-orm";
import { randomUUID } from "expo-crypto";
import { db } from "./client";
import { MEMBERS_TRIP_NAME_INDEX, members, NewMember } from "./schema";
import { uniqueViolationTarget } from "./sqliteErrors";
import { transformMemberRow } from "@/domain/transforms";
import { Member, MemberColor } from "@/types/TExpense";

export type InsertMemberResult =
  { kind: "added"; id: string } | { kind: "duplicate-name" };

export async function insertMember(
  data: Omit<NewMember, "id">,
): Promise<InsertMemberResult> {
  const id = randomUUID();
  try {
    await db.insert(members).values({ ...data, id });
  } catch (error) {
    if (uniqueViolationTarget(error) === `index '${MEMBERS_TRIP_NAME_INDEX}'`) {
      return { kind: "duplicate-name" };
    }
    throw error; // only the name index is an expected failure
  }
  return { kind: "added", id };
}

export type UpdateMemberResult =
  { kind: "updated" } | { kind: "duplicate-name" } | { kind: "not-found" };

export async function updateMember(
  id: string,
  data: { name: string; color: MemberColor },
): Promise<UpdateMemberResult> {
  try {
    const { changes } = await db
      .update(members)
      .set({ name: data.name, memberColor: data.color })
      .where(eq(members.id, id));
    return changes === 0 ? { kind: "not-found" } : { kind: "updated" };
  } catch (error) {
    if (uniqueViolationTarget(error) === `index '${MEMBERS_TRIP_NAME_INDEX}'`) {
      return { kind: "duplicate-name" }; // the index backs up the sheet's own check (ADR 0019)
    }
    throw error; // only the name index is an expected failure
  }
}

export type SetMemberPaymentQrResult =
  { kind: "updated" } | { kind: "not-found" };

// text null clears it; the remove Undo writes the old text back
export async function setMemberPaymentQr(args: {
  id: string;
  text: string | null;
}): Promise<SetMemberPaymentQrResult> {
  const { changes } = await db
    .update(members)
    .set({ paymentQr: args.text })
    .where(eq(members.id, args.id));
  return changes === 0 ? { kind: "not-found" } : { kind: "updated" };
}

export type DeleteMemberResult =
  { kind: "removed"; member: Member } | { kind: "not-found" };

export async function deleteMember(id: string): Promise<DeleteMemberResult> {
  const [row] = await db.delete(members).where(eq(members.id, id)).returning(); // the deleted row; none when the id is already gone
  return row
    ? { kind: "removed", member: transformMemberRow(row) }
    : { kind: "not-found" };
}

// Undo: the same id, color, owner flag and created_at, which insertMember can't give
export async function restoreMember(member: Member): Promise<void> {
  await db.insert(members).values(member);
}

export function getMembersByTripId(tripId: string) {
  return db
    .select()
    .from(members)
    .where(eq(members.tripId, tripId))
    .orderBy(members.createdAt);
}
