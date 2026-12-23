import { CURRENCY_OPTIONS } from "@/domain/currencies";
import { ACTIVITIES } from "@/domain/activities";
import { Currency } from "@/types/TCreateTrip";
import {
  Activity,
  Expense,
  ExpenseDraft,
  Member,
  RateSource,
  SplitMethod,
} from "@/types/TExpense";
import { formatAmountInput } from "@/utils/currency";
import { toDateId } from "@marceloterreiro/flash-calendar";
import { create } from "zustand";

const today = toDateId(new Date());

let lastRateRequest = 0;

interface ExpenseSheetState {
  activity: Activity;
  amount: string;
  description: string;
  date: string;
  members: Member[];
  paidByMemberId: string;
  selectedMemberIds: string[];
  splitMethod: SplitMethod;
  splitAmounts: Record<string, string>;
  splitShares: Record<string, number>;
  paidCurrency: Currency | null;
  rateInput: string;
  rateSource: RateSource;
  currency: Currency;
  tripName: string;
  expenses: Expense[];
  editingExpenseId: string | null;
  parkedAddDraft: ExpenseDraft | null;
  setActivity: (activity: Activity) => void;
  setAmount: (amount: string) => void;
  setDescription: (description: string) => void;
  setDate: (date: string) => void;
  setMembers: (members: Member[]) => void;
  setPaidByMemberId: (memberId: string) => void;
  setSelectedMemberIds: (memberIds: string[]) => void;
  selectMembers: (memberIds: string[]) => void;
  removeMemberFromDraft: (memberId: string, ownerId: string) => void;
  setSplitMethod: (splitMethod: SplitMethod) => void;
  setSplitAmounts: (splitAmounts: Record<string, string>) => void;
  setSplitShares: (splitShares: Record<string, number>) => void;
  setPaidCurrency: (
    currency: Currency | null,
    startingRateInput: string,
  ) => void;
  setRate: (rateInput: string, rateSource: RateSource) => void;
  pendingRateRequest: number | null;
  beginRateLookup: () => number;
  applyRate: (
    requestId: number,
    rateInput: string,
    rateSource: RateSource,
  ) => boolean;
  setCurrency: (currency: Currency) => void;
  setTripName: (tripName: string) => void;
  setExpenses: (expenses: Expense[]) => void;
  reset: () => void;
  resetDraft: () => void;
  setDraft: (draft: ExpenseDraft) => void;
  startEdit: (expenseId: string, draft: ExpenseDraft) => void;
  endEdit: () => void;
}

export const draftInitialState = {
  activity: ACTIVITIES[0],
  amount: "",
  description: "",
  date: today,
  paidByMemberId: "",
  selectedMemberIds: [] as string[],
  splitMethod: "equally" as SplitMethod,
  splitAmounts: {} as Record<string, string>,
  splitShares: {} as Record<string, number>,
  paidCurrency: null as Currency | null,
  rateInput: "",
  rateSource: { kind: "none" } as RateSource,
  pendingRateRequest: null as number | null,
};

function trimAmountInput(text: string, decimalDigits: number): string {
  if (text === "") return text;
  return decimalDigits === 0
    ? text.split(".")[0]
    : formatAmountInput(text, decimalDigits);
}

export const selectLensCurrency = (state: {
  paidCurrency: Currency | null;
  currency: Currency;
}): Currency => state.paidCurrency ?? state.currency;

export function pickDraft(state: ExpenseDraft): ExpenseDraft {
  return {
    activity: state.activity,
    amount: state.amount,
    description: state.description,
    date: state.date,
    paidByMemberId: state.paidByMemberId,
    selectedMemberIds: state.selectedMemberIds,
    splitMethod: state.splitMethod,
    splitAmounts: state.splitAmounts,
    splitShares: state.splitShares,
    paidCurrency: state.paidCurrency,
    rateInput: state.rateInput,
    rateSource: state.rateSource,
  };
}

function parkDraft(state: ExpenseDraft): ExpenseDraft {
  const draft = pickDraft(state);
  return draft.rateSource.kind === "loading"
    ? { ...draft, rateSource: { kind: "none" } }
    : draft;
}

const initialState: Omit<
  ExpenseSheetState,
  | "setActivity"
  | "setAmount"
  | "setDescription"
  | "setDate"
  | "setMembers"
  | "setPaidByMemberId"
  | "setSelectedMemberIds"
  | "selectMembers"
  | "removeMemberFromDraft"
  | "setSplitMethod"
  | "setSplitAmounts"
  | "setSplitShares"
  | "setPaidCurrency"
  | "setRate"
  | "beginRateLookup"
  | "applyRate"
  | "setCurrency"
  | "setTripName"
  | "setExpenses"
  | "reset"
  | "resetDraft"
  | "setDraft"
  | "startEdit"
  | "endEdit"
> = {
  ...draftInitialState,
  members: [],
  currency: CURRENCY_OPTIONS[0],
  tripName: "",
  expenses: [],
  editingExpenseId: null,
  parkedAddDraft: null,
};

export const useExpenseSheetStore = create<ExpenseSheetState>((set, get) => ({
  ...initialState,
  setActivity: (activity) => set({ activity }),
  setAmount: (amount) => set({ amount }),
  setDescription: (description) => set({ description }),
  setDate: (date) => set({ date }),
  setMembers: (members) => set({ members }),
  setPaidByMemberId: (paidByMemberId) => set({ paidByMemberId }),
  setSelectedMemberIds: (selectedMemberIds) =>
    set((state) => ({
      selectedMemberIds,
      splitAmounts: Object.fromEntries(
        Object.entries(state.splitAmounts).filter(([memberId]) =>
          selectedMemberIds.includes(memberId),
        ),
      ),
    })),
  selectMembers: (memberIds) =>
    set((state) => {
      const added = memberIds.filter(
        (id) => !state.selectedMemberIds.includes(id),
      );
      if (added.length === 0) return {};
      const splitAmounts = { ...state.splitAmounts };
      added.forEach((id) => delete splitAmounts[id]);
      return {
        selectedMemberIds: [...state.selectedMemberIds, ...added],
        splitAmounts,
        splitShares: {
          ...state.splitShares,
          ...Object.fromEntries(added.map((id) => [id, 1])),
        },
      };
    }),
  removeMemberFromDraft: (memberId, ownerId) =>
    set((state) => {
      const splitAmounts = { ...state.splitAmounts };
      const splitShares = { ...state.splitShares };
      delete splitAmounts[memberId];
      delete splitShares[memberId];
      return {
        selectedMemberIds: state.selectedMemberIds.filter(
          (id) => id !== memberId,
        ),
        splitAmounts,
        splitShares,
        paidByMemberId:
          state.paidByMemberId === memberId ? ownerId : state.paidByMemberId,
      };
    }),
  setSplitMethod: (splitMethod) => set({ splitMethod }),
  setSplitAmounts: (splitAmounts) => set({ splitAmounts }),
  setSplitShares: (splitShares) => set({ splitShares }),
  setPaidCurrency: (currency, startingRateInput) =>
    set((state) => {
      const paidCurrency =
        currency === null || currency.code === state.currency.code
          ? null
          : currency;
      const { decimalDigits } = paidCurrency ?? state.currency;
      const rateInput = paidCurrency ? startingRateInput : "";
      const rateSource: RateSource =
        rateInput === "" ? { kind: "none" } : { kind: "trip" };
      return {
        paidCurrency,
        rateInput,
        rateSource,
        pendingRateRequest: null,
        amount: trimAmountInput(state.amount, decimalDigits),
        splitAmounts: Object.fromEntries(
          Object.entries(state.splitAmounts).map(([memberId, text]) => [
            memberId,
            trimAmountInput(text, decimalDigits),
          ]),
        ),
      };
    }),
  setRate: (rateInput, rateSource) =>
    set({ rateInput, rateSource, pendingRateRequest: null }),
  beginRateLookup: () => {
    lastRateRequest += 1;
    set({
      rateSource: { kind: "loading" },
      pendingRateRequest: lastRateRequest,
    });
    return lastRateRequest;
  },
  applyRate: (requestId, rateInput, rateSource) => {
    if (get().pendingRateRequest !== requestId) return false;
    set({ rateInput, rateSource, pendingRateRequest: null });
    return true;
  },
  setCurrency: (currency) => set({ currency }),
  setTripName: (tripName) => set({ tripName }),
  setExpenses: (expenses) => set({ expenses }),
  reset: () => set(initialState),
  resetDraft: () => set(draftInitialState),
  setDraft: (draft) => set({ ...draft, pendingRateRequest: null }),
  startEdit: (expenseId, draft) =>
    set((state) => {
      if (state.editingExpenseId === expenseId) return {};
      return {
        ...draft,
        editingExpenseId: expenseId,
        pendingRateRequest: null,
        parkedAddDraft:
          state.editingExpenseId === null
            ? parkDraft(state)
            : state.parkedAddDraft,
      };
    }),
  endEdit: () =>
    set((state) => {
      if (state.editingExpenseId === null) return {};
      return {
        ...(state.parkedAddDraft ?? draftInitialState),
        editingExpenseId: null,
        pendingRateRequest: null,
        parkedAddDraft: null,
      };
    }),
}));
