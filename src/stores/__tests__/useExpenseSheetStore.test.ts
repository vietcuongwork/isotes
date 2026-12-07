import { ACTIVITIES } from "@/domain/activities";
import { CURRENCY_OPTIONS } from "@/domain/currencies";
import {
  draftInitialState,
  selectLensCurrency,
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
  paid: null,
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

describe("the currency lens", () => {
  const state = () => useExpenseSheetStore.getState();
  const currency = (code: string) => {
    const found = CURRENCY_OPTIONS.find((c) => c.code === code);
    if (!found) throw new Error(`no currency ${code}`);
    return found;
  };

  beforeEach(() => {
    state().setCurrency(currency("JPY"));
  });

  it("keeps the typed amount when euro is picked, with its starting rate", () => {
    state().setAmount("20");

    state().setPaidCurrency(currency("EUR"), "162");

    expect(state().paidCurrency?.code).toBe("EUR");
    expect(state().amount).toBe("20");
    expect(state().rateInput).toBe("162");
    expect(selectLensCurrency(state()).code).toBe("EUR");
  });

  it("trims the typed decimals when won is picked", () => {
    state().setPaidCurrency(currency("EUR"), "162");
    state().setAmount("20.50");
    state().setSplitAmounts({ ana: "12.25", ben: "1,208.5" });

    state().setPaidCurrency(currency("KRW"), "");

    expect(state().amount).toBe("20");
    expect(state().splitAmounts).toEqual({ ana: "12", ben: "1,208" });
    expect(state().rateInput).toBe("");
  });

  it("turns the lens off and keeps the digits when the trip currency is picked", () => {
    state().setPaidCurrency(currency("KRW"), "0.1093");
    state().setAmount("2,000");

    state().setPaidCurrency(currency("JPY"), "");

    expect(state().paidCurrency).toBeNull();
    expect(state().amount).toBe("2,000");
    expect(state().rateInput).toBe("");
    expect(selectLensCurrency(state()).code).toBe("JPY");
  });

  it("sets the rate text and its source with setRate", () => {
    state().setRate("165.5", { kind: "typed" });

    expect(state().rateInput).toBe("165.5");
    expect(state().rateSource).toEqual({ kind: "typed" });
  });

  it("marks a starting rate from the trip as the trip's", () => {
    state().setPaidCurrency(currency("EUR"), "162");

    expect(state().rateSource).toEqual({ kind: "trip" });
  });

  it("marks a pick with no starting rate as having none", () => {
    state().setRate("165.5", { kind: "typed" });

    state().setPaidCurrency(currency("KRW"), "");

    expect(state().rateSource).toEqual({ kind: "none" });
  });

  it("clears the paid currency and rate on resetDraft", () => {
    state().setPaidCurrency(currency("EUR"), "162");

    state().resetDraft();

    expect(state().paidCurrency).toBeNull();
    expect(state().rateInput).toBe("");
    expect(state().currency.code).toBe("JPY");
  });

  it("parks the lens with the Add draft and puts it back", () => {
    state().setPaidCurrency(currency("EUR"), "162");

    state().startEdit("e1", draftInitialState);
    expect(state().paidCurrency).toBeNull();
    state().endEdit();

    expect(state().paidCurrency?.code).toBe("EUR");
    expect(state().rateInput).toBe("162");
  });
});

describe("the rate lookup guard", () => {
  const state = () => useExpenseSheetStore.getState();
  const currency = (code: string) => {
    const found = CURRENCY_OPTIONS.find((c) => c.code === code);
    if (!found) throw new Error(`no currency ${code}`);
    return found;
  };
  const fetched = {
    kind: "fetched",
    date: "2026-01-01",
    fetchedAt: 1,
  } as const;

  beforeEach(() => {
    state().setCurrency(currency("JPY"));
    state().setPaidCurrency(currency("EUR"), "");
  });

  it("marks the draft loading while a lookup runs", () => {
    state().beginRateLookup();

    expect(state().rateSource).toEqual({ kind: "loading" });
  });

  it("applies only the newest request's rate", () => {
    const a = state().beginRateLookup();
    const b = state().beginRateLookup();

    expect(state().applyRate(a, "174.18", fetched)).toBe(false);
    expect(state().rateSource).toEqual({ kind: "loading" });
    expect(state().applyRate(b, "175", fetched)).toBe(true);

    expect(state().rateInput).toBe("175");
    expect(state().rateSource).toEqual(fetched);
    expect(state().pendingRateRequest).toBeNull();
  });

  it("drops a result that lands after startEdit", () => {
    const a = state().beginRateLookup();
    state().startEdit("e1", draftInitialState);

    expect(state().applyRate(a, "174.18", fetched)).toBe(false);
    expect(state().rateInput).toBe("");
  });

  it("parks a loading draft as having no rate source", () => {
    const a = state().beginRateLookup();
    state().startEdit("e1", draftInitialState);
    state().endEdit();

    expect(state().paidCurrency?.code).toBe("EUR");
    expect(state().rateSource).toEqual({ kind: "none" });
    expect(state().applyRate(a, "174.18", fetched)).toBe(false);
  });

  it.each([
    ["resetDraft", () => state().resetDraft()],
    ["reset", () => state().reset()],
    ["setDraft", () => state().setDraft(draftInitialState)],
    [
      "a pick of the trip currency",
      () => state().setPaidCurrency(currency("JPY"), ""),
    ],
    ["a typed rate", () => state().setRate("160", { kind: "typed" })],
  ])("drops a pending result after %s", (_, replace) => {
    const a = state().beginRateLookup();
    replace();

    expect(state().applyRate(a, "174.18", fetched)).toBe(false);
    expect(state().pendingRateRequest).toBeNull();
  });
});
