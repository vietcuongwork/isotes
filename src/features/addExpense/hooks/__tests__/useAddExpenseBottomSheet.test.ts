import { act, renderHook } from "@testing-library/react-native";
import {
  insertExpenseWithSplits,
  updateExpenseWithSplits,
} from "@/db/expenses";
import { ACTIVITIES } from "@/domain/activities";
import { getDraftFromExpense } from "@/domain/expenseDraft";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import type { Expense, ExpenseDraft, Member } from "@/types/TExpense";
import useAddExpenseBottomSheet from "../useAddExpenseBottomSheet";

// The seam: the database writes, replaced by promises the test settles
jest.mock("@/db/expenses", () => ({
  insertExpenseWithSplits: jest.fn(),
  updateExpenseWithSplits: jest.fn(),
}));
// The hook and store pull flash-calendar → flash-list ESM, which Jest doesn't transform
jest.mock("@marceloterreiro/flash-calendar", () => ({
  toDateId: () => "2026-01-01",
}));

const you: Member = {
  id: "m1",
  tripId: "t1",
  name: "You",
  isOwner: true,
  memberColor: "sand",
  paymentQr: null,
  createdAt: 0,
};

const saved: Expense = {
  id: "e1",
  tripId: "t1",
  paidByMemberId: you.id,
  amount: 5,
  description: "Dinner",
  activity: ACTIVITIES[0],
  date: "2026-01-01",
  splitMethod: "equally",
  createdAt: 0,
  splits: [
    {
      id: "s1",
      expenseId: "e1",
      memberId: you.id,
      individualAmount: 5,
      shares: null,
      paidIndividualAmount: null,
    },
  ],
  paid: null,
};

// An edit draft whose amount differs from the saved expense, so Save is on
function startEditWithChange(changes: Partial<ExpenseDraft> = {}) {
  useExpenseSheetStore.getState().startEdit(saved.id, {
    ...getDraftFromExpense(saved, 2),
    amount: "7.25",
    ...changes,
  });
}

beforeEach(() => {
  jest.mocked(insertExpenseWithSplits).mockReset();
  jest.mocked(updateExpenseWithSplits).mockReset();
  useExpenseSheetStore.getState().reset();
  useExpenseSheetStore.setState({
    members: [you],
    paidByMemberId: you.id,
    selectedMemberIds: [you.id],
    amount: "7.25",
  });
});

it("saves once when Save is pressed again while the first save is pending", async () => {
  let finishInsert!: () => void;
  jest.mocked(insertExpenseWithSplits).mockReturnValue(
    new Promise<string>((resolve) => {
      finishInsert = () => resolve("e1");
    }),
  );
  const onClose = jest.fn();
  const { result } = await renderHook(() =>
    useAddExpenseBottomSheet({ onClose, mode: { kind: "add" } }),
  );

  await act(async () => {
    // Both presses use the same render, as two taps inside one frame do
    const first = result.current.handleSubmit();
    const second = result.current.handleSubmit();
    finishInsert();
    await Promise.all([first, second]);
  });

  expect(insertExpenseWithSplits).toHaveBeenCalledTimes(1);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("updates once when Save changes is pressed again while the first save is pending", async () => {
  startEditWithChange();
  let finishUpdate!: () => void;
  jest.mocked(updateExpenseWithSplits).mockReturnValue(
    new Promise((resolve) => {
      finishUpdate = () => resolve({ kind: "updated" });
    }),
  );
  const onClose = jest.fn();
  const { result } = await renderHook(() =>
    useAddExpenseBottomSheet({
      onClose,
      mode: { kind: "edit", expense: saved, onSettled: jest.fn() },
    }),
  );

  await act(async () => {
    const first = result.current.handleSubmit();
    const second = result.current.handleSubmit();
    finishUpdate();
    await Promise.all([first, second]);
  });

  expect(updateExpenseWithSplits).toHaveBeenCalledTimes(1);
  expect(onClose).toHaveBeenCalledTimes(1);
});

describe("after an edit is saved", () => {
  it.each([
    ["Dinner", "Dinner"],
    ["", "Food"], // no description: the activity's label
  ])(
    "reports %j with the title %j, then closes",
    async (description, title) => {
      startEditWithChange({
        description,
        activity: ACTIVITIES.find((a) => a.id === "food")!,
      });
      jest
        .mocked(updateExpenseWithSplits)
        .mockResolvedValue({ kind: "updated" });
      const onClose = jest.fn();
      const onSettled = jest.fn();
      const { result } = await renderHook(() =>
        useAddExpenseBottomSheet({
          onClose,
          mode: { kind: "edit", expense: saved, onSettled },
        }),
      );

      await act(() => result.current.handleSubmit());

      expect(onSettled.mock.calls).toEqual([
        [{ kind: "updated", expenseId: saved.id, title }],
      ]);
      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );

  it("reports not-found and closes when the expense is gone", async () => {
    startEditWithChange();
    // Deleted elsewhere while the sheet was open
    jest
      .mocked(updateExpenseWithSplits)
      .mockResolvedValue({ kind: "not-found" });
    const onClose = jest.fn();
    const onSettled = jest.fn();
    const { result } = await renderHook(() =>
      useAddExpenseBottomSheet({
        onClose,
        mode: { kind: "edit", expense: saved, onSettled },
      }),
    );

    await act(() => result.current.handleSubmit());

    expect(onSettled.mock.calls).toEqual([[{ kind: "not-found" }]]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("the amount's error", () => {
  const euro = { code: "EUR", name: "Euro", symbol: "€", decimalDigits: 2 };
  const render = () =>
    renderHook(() =>
      useAddExpenseBottomSheet({ onClose: jest.fn(), mode: { kind: "add" } }),
    );

  it("blocks Save while the rate loads, even with a rate in the field", async () => {
    useExpenseSheetStore.setState({
      paidCurrency: euro,
      rateInput: "174.18",
      rateSource: { kind: "loading" },
    });
    const { result } = await render();

    await act(() => result.current.handleSubmit());

    expect(insertExpenseWithSplits).not.toHaveBeenCalled();
    expect(result.current.amountError).toBe("loading");
  });

  it("names a missing rate", async () => {
    useExpenseSheetStore.setState({ paidCurrency: euro, rateInput: "" });
    const { result } = await render();

    await act(() => result.current.handleSubmit());

    expect(result.current.amountError).toBe("rate");
  });

  it("names a missing amount, and nothing before a save", async () => {
    useExpenseSheetStore.setState({ amount: "" });
    const { result } = await render();
    expect(result.current.amountError).toBeNull();

    await act(() => result.current.handleSubmit());

    expect(result.current.amountError).toBe("amount");
  });
});
