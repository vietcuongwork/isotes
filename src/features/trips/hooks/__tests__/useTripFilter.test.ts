import { useTripFilter } from "@/features/trips/hooks/useTrips";
import { initialState, useTripFilterStore } from "@/stores/useTripFilterStore";
import { act, renderHook } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";

jest.mock("expo-haptics", () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
}));
// useTrips' own imports; useTripFilter reads none of them
jest.mock("@/db/trips", () => ({ getTripsWithRelations: jest.fn() }));
jest.mock("expo-router", () => ({}));
// tripsHelpers → expenseHelpers imports the draft store only for its dirty
// check; the real store pulls flash-calendar → flash-list ESM, which Jest doesn't transform
jest.mock("@/stores/useExpenseSheetStore", () => ({ draftInitialState: {} }));

const mockSelection = jest.mocked(Haptics.selectionAsync);

describe("useTripFilter", () => {
  beforeEach(() => {
    mockSelection.mockClear();
    useTripFilterStore.setState(initialState);
  });

  it("ticks once when a pick changes the filter, and not for the same one", async () => {
    const { result } = await renderHook(() => useTripFilter());

    await act(async () => result.current.setFilter("owe"));
    expect(mockSelection).toHaveBeenCalledTimes(1);
    expect(result.current.filter).toBe("owe");

    await act(async () => result.current.setFilter("owe"));
    expect(mockSelection).toHaveBeenCalledTimes(1);

    // The chip's ✕ and "Show all trips" clear through the same setter
    await act(async () => result.current.setFilter("all"));
    expect(mockSelection).toHaveBeenCalledTimes(2);
  });

  it("ticks once when a pick changes the sort, and not for the same one", async () => {
    const { result } = await renderHook(() => useTripFilter());

    await act(async () => result.current.setSort("recent"));
    expect(mockSelection).not.toHaveBeenCalled();

    await act(async () => result.current.setSort("oldest"));
    expect(mockSelection).toHaveBeenCalledTimes(1);
    expect(result.current.sort).toBe("oldest");
  });
});
