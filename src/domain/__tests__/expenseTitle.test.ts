import { ACTIVITIES } from "@/domain/activities";

import { getExpenseTitle } from "../expenseTitle";

const food = ACTIVITIES.find((a) => a.id === "food")!;

describe("getExpenseTitle", () => {
  it("returns the description when there is one", () => {
    expect(getExpenseTitle({ description: "Dinner", activity: food })).toBe(
      "Dinner",
    );
  });

  it("falls back to the activity's label when the description is empty", () => {
    expect(getExpenseTitle({ description: "", activity: food })).toBe("Food");
  });
});
