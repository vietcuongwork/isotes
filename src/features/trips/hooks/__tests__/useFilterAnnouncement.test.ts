import { useFilterAnnouncement } from "@/features/trips/hooks/useFilterAnnouncement";
import { TripFilter } from "@/types/TTrips";
import { renderHook } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

// tripsHelpers → expenseHelpers imports the draft store only for its dirty
// check; the real store pulls flash-calendar → flash-list ESM, which Jest doesn't transform
jest.mock("@/stores/useExpenseSheetStore", () => ({ draftInitialState: {} }));

interface Props {
  filter: TripFilter;
  count: number | undefined;
  isActive?: boolean;
}

describe("useFilterAnnouncement", () => {
  const announce = jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});

  beforeEach(() => {
    announce.mockClear();
  });

  const render = (initialProps: Props) =>
    renderHook(
      (props: Props) =>
        useFilterAnnouncement(
          props.filter,
          props.count,
          props.isActive ?? true,
        ),
      { initialProps },
    );

  it("says nothing on mount, or when only the count changes", async () => {
    const { rerender } = await render({ filter: "all", count: 4 });
    await rerender({ filter: "all", count: 3 });
    expect(announce).not.toHaveBeenCalled();
  });

  it("reads the new count after a filter change", async () => {
    const { rerender } = await render({ filter: "all", count: 4 });
    await rerender({ filter: "owe", count: 2 });
    expect(announce.mock.calls).toEqual([["2 trips"]]);

    await rerender({ filter: "get", count: 1 });
    expect(announce).toHaveBeenLastCalledWith("1 trip");
  });

  it("waits for the count before reading it", async () => {
    const { rerender } = await render({ filter: "all", count: undefined });
    await rerender({ filter: "owe", count: undefined });
    expect(announce).not.toHaveBeenCalled();

    await rerender({ filter: "owe", count: 0 });
    expect(announce.mock.calls).toEqual([["0 trips"]]);
  });

  it("says nothing while inactive, nor when it becomes active again", async () => {
    // A pick in the drawer while Trips sits under the trip
    const { rerender } = await render({
      filter: "all",
      count: 4,
      isActive: false,
    });
    await rerender({ filter: "owe", count: 2, isActive: false });
    expect(announce).not.toHaveBeenCalled();

    await rerender({ filter: "owe", count: 2, isActive: true });
    expect(announce).not.toHaveBeenCalled();

    await rerender({ filter: "get", count: 1, isActive: true });
    expect(announce.mock.calls).toEqual([["1 trip"]]);
  });
});
