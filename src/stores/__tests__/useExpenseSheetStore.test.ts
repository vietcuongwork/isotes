import { ACTIVITIES } from "@/domain/activities";
import {
  draftInitialState,
  useExpenseSheetStore,
} from "@/stores/useExpenseSheetStore";
import { Expense } from "@/types/TExpense";

jest.mock("@marceloterreiro/flash-calendar", () => ({
  toDateId: () => "2026-01-01",
}));

const lunch: Expense = {
  id: "e1",
  tripId: "t1",
  paidByMemberId: "you",
  amount: 12,
  description: "Lunch",
  activity: ACTIVITIES[0],
  date: "2026-11-09",
  splitMethod: "equally",
  createdAt: 0,
  splits: [],
};

beforeEach(() => {
  useExpenseSheetStore.getState().reset();
});

describe("selectMembers", () => {
  it("gives a newly selected member 1 share and drops their old amount", () => {
    useExpenseSheetStore.getState().setSplitAmounts({ mai: "12" });

    useExpenseSheetStore.getState().selectMembers(["mai"]);

    const state = useExpenseSheetStore.getState();
    expect(state.selectedMemberIds).toEqual(["mai"]);
    expect(state.splitAmounts).toEqual({});
    expect(state.splitShares).toEqual({ mai: 1 });
  });
});

describe("setSelectedMemberIds", () => {
  it("drops the typed amount of someone leaving the split", () => {
    useExpenseSheetStore.getState().setSelectedMemberIds(["ana", "ben"]);
    useExpenseSheetStore.getState().setSplitAmounts({ ana: "15", ben: "20" });

    useExpenseSheetStore.getState().setSelectedMemberIds(["ana"]);

    expect(useExpenseSheetStore.getState().splitAmounts).toEqual({ ana: "15" });
  });

  it("brings no old amounts back when None is followed by Everyone", () => {
    useExpenseSheetStore.getState().setSelectedMemberIds(["ana", "ben"]);
    useExpenseSheetStore.getState().setSplitAmounts({ ana: "15" });

    useExpenseSheetStore.getState().setSelectedMemberIds([]);
    useExpenseSheetStore.getState().setSelectedMemberIds(["ana", "ben"]);

    expect(useExpenseSheetStore.getState().splitAmounts).toEqual({});
  });
});

describe("expenses", () => {
  it("survives resetDraft", () => {
    useExpenseSheetStore.getState().setExpenses([lunch]);
    useExpenseSheetStore.getState().resetDraft();
    expect(useExpenseSheetStore.getState().expenses).toEqual([lunch]);
  });

  it("is emptied by reset", () => {
    useExpenseSheetStore.getState().setExpenses([lunch]);
    useExpenseSheetStore.getState().reset();
    expect(useExpenseSheetStore.getState().expenses).toEqual([]);
  });
});

describe("removeMemberFromDraft", () => {
  beforeEach(() => {
    const store = useExpenseSheetStore.getState();
    store.setPaidByMemberId("mai");
    store.setSelectedMemberIds(["you", "mai"]);
    store.setSplitShares({ you: 1, mai: 2 });
    store.setSplitAmounts({ you: "5", mai: "7" });
  });

  it("takes the person out of the split and gives the payer to the owner", () => {
    useExpenseSheetStore.getState().removeMemberFromDraft("mai", "you");

    const state = useExpenseSheetStore.getState();
    expect(state.selectedMemberIds).toEqual(["you"]);
    expect(state.splitShares).toEqual({ you: 1 });
    expect(state.splitAmounts).toEqual({ you: "5" });
    expect(state.paidByMemberId).toBe("you");
  });

  it("leaves the draft alone for someone not in it", () => {
    const before = useExpenseSheetStore.getState();

    useExpenseSheetStore.getState().removeMemberFromDraft("linh", "you");

    const after = useExpenseSheetStore.getState();
    expect(after.selectedMemberIds).toEqual(before.selectedMemberIds);
    expect(after.paidByMemberId).toBe("mai");
  });

  it("keeps an empty payer empty after resetDraft", () => {
    useExpenseSheetStore.getState().resetDraft();

    useExpenseSheetStore.getState().removeMemberFromDraft("mai", "you");

    expect(useExpenseSheetStore.getState().paidByMemberId).toBe("");
  });
});

describe("startEdit and endEdit", () => {
  const editDraft = (amount: string) => ({ ...draftInitialState, amount });
  const state = () => useExpenseSheetStore.getState();

  it("parks the Add draft and puts it back", () => {
    state().setAmount("12");

    state().startEdit("e1", editDraft("99"));
    expect(state().amount).toBe("99");
    state().endEdit();

    expect(state().amount).toBe("12");
    expect(state().editingExpenseId).toBeNull();
    expect(state().parkedAddDraft).toBeNull();
  });

  it("keeps the edited draft when the same expense is opened again", () => {
    state().startEdit("e1", editDraft("99"));
    state().setAmount("100");

    state().startEdit("e1", editDraft("99"));

    expect(state().amount).toBe("100");
  });

  it("loads a second expense's draft and still restores the Add draft", () => {
    state().setAmount("12");
    state().startEdit("e1", editDraft("99"));

    state().startEdit("e2", editDraft("50"));
    expect(state().amount).toBe("50");
    expect(state().editingExpenseId).toBe("e2");
    state().endEdit();

    expect(state().amount).toBe("12");
  });

  it("does nothing on endEdit with no edit", () => {
    state().setAmount("12");

    state().endEdit();

    expect(state().amount).toBe("12");
  });

  it("stays empty when reset runs before endEdit, as on a trip switch", () => {
    state().setAmount("12");
    state().startEdit("e1", editDraft("99"));

    state().reset();
    state().endEdit();

    expect(state().amount).toBe("");
    expect(state().editingExpenseId).toBeNull();
  });

  it("replaces the draft fields with setDraft", () => {
    state().setDraft(editDraft("7"));

    expect(state().amount).toBe("7");
  });

  it("leaves the session fields alone", () => {
    state().setExpenses([lunch]);
    state().setTripName("Kyoto");

    state().startEdit("e1", editDraft("99"));
    state().setDraft(editDraft("1"));
    state().endEdit();

    expect(state().expenses).toEqual([lunch]);
    expect(state().tripName).toBe("Kyoto");
  });
});
