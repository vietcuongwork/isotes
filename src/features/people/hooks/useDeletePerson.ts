import { DeleteMemberResult, deleteMember } from "@/db/members";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { useRemovedPersonStore } from "@/stores/useRemovedPersonStore";

export default function useDeletePerson() {
  const removeMemberFromDraft = useExpenseSheetStore(
    (state) => state.removeMemberFromDraft,
  );

  return async (
    memberId: string,
    ownerId: string,
  ): Promise<DeleteMemberResult> => {
    const epoch = useRemovedPersonStore.getState().epoch;
    const result = await deleteMember(memberId);
    if (__DEV__ && result.kind === "not-found") {
      console.warn("[useDeletePerson] member already gone", memberId);
    }
    removeMemberFromDraft(memberId, ownerId);
    const { epoch: now, setRemoved } = useRemovedPersonStore.getState();
    if (result.kind === "removed" && epoch === now) setRemoved(result.member);
    return result;
  };
}
