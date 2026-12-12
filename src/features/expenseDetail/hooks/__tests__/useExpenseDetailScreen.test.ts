import { deleteExpense } from "@/db/expenses";
import { deletePhotoFiles } from "@/domain/photoFiles";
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
jest.mock("@/domain/photoFiles", () => ({ deletePhotoFiles: jest.fn() }));
jest.mock("@/db/expensePhotos", () => ({ getPhotosByTripId: jest.fn() }));
jest.mock("@/db/expenseRevisions", () => ({
  getRevisionCountsByTripId: jest.fn(),
}));
jest.mock("drizzle-orm/expo-sqlite", () => ({
  useLiveQuery: () => ({ data: [] }),
}));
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

  // A new date moves the edited expense to the end, and the store re-sorts
  // before or after the sheet reports the save
  it("keeps the edited expense on screen when a new date re-sorts it", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ tripId: "t1", expenseId: "e1" });
    const { result } = await renderHook(() => useExpenseDetailScreen());
    await act(() => result.current.onLayout(layout(600)));
    // Paged away and back, so the page comes from the screen's own moves
    await act(() => result.current.goTo(1));
    await act(() => result.current.goTo(0));
    useExpenseSheetStore.setState({ editingExpenseId: "e1" }); // the edit sheet is open on e1

    await act(() =>
      useExpenseSheetStore.setState({
        expenses: [expense("e2"), expense("e3"), expense("e1")],
      }),
    );

    expect(result.current.pager.label).toBe("Expense 3 of 3");
    expect(result.current.currentExpense?.id).toBe("e1");
    // No render showed another expense, so the closing sheet keeps the edit
    expect(useExpenseSheetStore.getState().editingExpenseId).toBe("e1");
  });

  it("shows the expense above a deleted one before the store drops it", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ tripId: "t1", expenseId: "e2" });
    jest
      .mocked(deleteExpense)
      .mockResolvedValue({ kind: "deleted", photoFileNames: [] });
    const { result } = await renderHook(() => useExpenseDetailScreen());

    await act(() => result.current.handleDelete());
    expect(result.current.currentExpense?.id).toBe("e1");
    await act(() =>
      useExpenseSheetStore.setState({
        expenses: [expense("e1"), expense("e3")],
      }),
    );

    expect(result.current.pager.label).toBe("Expense 1 of 2");
    expect(result.current.isMissing).toBe(false);
  });

  it("deletes the photo files the delete returned, and none when the expense was gone", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ tripId: "t1", expenseId: "e2" });
    jest
      .mocked(deleteExpense)
      .mockResolvedValueOnce({ kind: "not-found" })
      .mockResolvedValueOnce({
        kind: "deleted",
        photoFileNames: ["a.jpg", "b.heic"],
      });
    const { result } = await renderHook(() => useExpenseDetailScreen());

    await act(() => result.current.handleDelete());
    expect(deletePhotoFiles).not.toHaveBeenCalled();

    await act(() => result.current.handleDelete());
    expect(deletePhotoFiles).toHaveBeenCalledWith(["a.jpg", "b.heic"]);
  });
});
