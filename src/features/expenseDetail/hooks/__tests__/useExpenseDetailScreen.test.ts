import useExpenseDetailScreen from "@/features/expenseDetail/hooks/useExpenseDetailScreen";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { Expense } from "@/types/TExpense";
import { act, renderHook } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";

jest.mock("expo-router", () => ({
  useLocalSearchParams: jest.fn(),
}));
jest.mock("@/db/expenses", () => ({ deleteExpense: jest.fn() }));
// The expense sheet store pulls flash-calendar → flash-list ESM, which Jest doesn't transform
jest.mock("@marceloterreiro/flash-calendar", () => ({
  toDateId: () => "2026-01-01",
}));

const expense = (id: string) => ({ id }) as Expense;
const layout = (height: number) =>
  ({ nativeEvent: { layout: { height } } }) as LayoutChangeEvent;
const scrollEnd = (y: number) =>
  ({
    nativeEvent: { contentOffset: { x: 0, y } },
  }) as NativeSyntheticEvent<NativeScrollEvent>;

beforeEach(() => {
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
    expect(result.current.pager.label).toBe("Expense 2 of 3");
  });

  it("keeps a second pager tap's page when the first tap's scroll ends early", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ tripId: "t1", expenseId: "e3" });
    const { result } = await renderHook(() => useExpenseDetailScreen());
    await act(() => result.current.onLayout(layout(600)));
    await act(() => result.current.goTo(1));
    await act(() => result.current.goTo(0));
    // iOS ends the first scroll where the second tap stopped it, still on page 3
    await act(() => result.current.onMomentumScrollEnd(scrollEnd(1200)));
    expect(result.current.pager.label).toBe("Expense 1 of 3");
    await act(() => result.current.onMomentumScrollEnd(scrollEnd(0)));
    expect(result.current.pager.label).toBe("Expense 1 of 3");
  });

  it("follows a drag that starts during a pager tap's scroll", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ tripId: "t1", expenseId: "e3" });
    const { result } = await renderHook(() => useExpenseDetailScreen());
    await act(() => result.current.onLayout(layout(600)));
    await act(() => result.current.goTo(1));
    await act(() => result.current.onScrollBeginDrag());
    await act(() => result.current.onMomentumScrollEnd(scrollEnd(0)));
    expect(result.current.pager.label).toBe("Expense 1 of 3");
  });
});
