import { Member } from "@/types/TExpense";

export function getOwnerId(members: Pick<Member, "id" | "isOwner">[]): string {
  return members.find((m) => m.isOwner)?.id ?? "";
}

export function sortOwnerFirst<T extends Pick<Member, "isOwner">>(
  members: T[],
): T[] {
  return [...members].sort((a, b) => Number(b.isOwner) - Number(a.isOwner));
}
