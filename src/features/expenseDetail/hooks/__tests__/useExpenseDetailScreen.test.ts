import useExpenseDetailScreen from "@/features/expenseDetail/hooks/useExpenseDetailScreen";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { Expense } from "@/types/TExpense";
import { renderHook } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";

jest.mock("expo-router", () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));
// The expense sheet store pulls flash-calendar → flash-list ESM, which Jest doesn't transform
jest.mock("@marceloterreiro/flash-calendar", () => ({
  toDateId: () => "2026-01-01",
}));

const expense = (id: string) => ({ id }) as Expense;

beforeEach(() => {
  jest.mocked(router.back).mockReset();
  useExpenseSheetStore.setState({
    expenses: [expense("e1"), expense("e2"), expense("e3")],
    members: [],
  });
});

describe("useExpenseDetailScreen", () => {
  it("finds the route expense's index in the store's order", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ tripId: "t1", expenseId: "e2" });
    const { result } = await renderHook(() => useExpenseDetailScreen());
    expect(result.current.initialIndex).toBe(1);
    expect(router.back).not.toHaveBeenCalled();
  });

  it("goes back once when the expense id isn't in the trip", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ tripId: "t1", expenseId: "missing" });
    const { result, rerender } = await renderHook(() =>
      useExpenseDetailScreen(),
    );
    await rerender({});
    expect(result.current.initialIndex).toBe(-1);
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it("waits while the store has no expenses", async () => {
    useExpenseSheetStore.setState({ expenses: [] });
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ tripId: "t1", expenseId: "e1" });
    await renderHook(() => useExpenseDetailScreen());
    expect(router.back).not.toHaveBeenCalled();
  });
});
