import { initialState, useTripFilterStore } from "../useTripFilterStore";

describe("useTripFilterStore", () => {
  beforeEach(() => {
    useTripFilterStore.setState(initialState);
  });

  it("starts on all trips, recently viewed first", () => {
    const { filter, sort } = useTripFilterStore.getState();
    expect(filter).toBe("all");
    expect(sort).toBe("recent");
  });

  it("sets and clears the filter, leaving the sort as it was", () => {
    useTripFilterStore.getState().setSort("oldest");
    useTripFilterStore.getState().setFilter("owe");
    expect(useTripFilterStore.getState().filter).toBe("owe");

    useTripFilterStore.getState().setFilter("all");
    expect(useTripFilterStore.getState().filter).toBe("all");
    expect(useTripFilterStore.getState().sort).toBe("oldest");
  });
});
