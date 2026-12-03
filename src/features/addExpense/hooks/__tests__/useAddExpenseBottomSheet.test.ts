import { act, renderHook } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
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
    },
  ],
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
    useAddExpenseBottomSheet({ onClose }),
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
    useAddExpenseBottomSheet({ onClose, editing: saved }),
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
    ["Dinner", "Dinner updated"],
    ["", "Food updated"], // no description: the activity's label
  ])("announces %j once as %j", async (description, message) => {
    const announce = jest
      .spyOn(AccessibilityInfo, "announceForAccessibility")
      .mockImplementation(() => {});
    announce.mockClear();
    startEditWithChange({
      description,
      activity: ACTIVITIES.find((a) => a.id === "food")!,
    });
    jest.mocked(updateExpenseWithSplits).mockResolvedValue({ kind: "updated" });
    const { result } = await renderHook(() =>
      useAddExpenseBottomSheet({ onClose: jest.fn(), editing: saved }),
    );

    await act(() => result.current.handleSubmit());

    expect(announce.mock.calls).toEqual([[message]]);
  });
});
