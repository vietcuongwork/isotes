import { Member } from "@/types/TExpense";

// The trip owner's (You's) id; "" before the members load
export function getOwnerId(members: Pick<Member, "id" | "isOwner">[]): string {
  return members.find((m) => m.isOwner)?.id ?? "";
}

// People tab order: You first, then the order members were added.
// The query already sorts by createdAt and sort() is stable, so ties keep it.
export function sortOwnerFirst<T extends Pick<Member, "isOwner">>(
  members: T[],
): T[] {
  return [...members].sort((a, b) => Number(b.isOwner) - Number(a.isOwner));
}
