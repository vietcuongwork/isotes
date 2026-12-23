import { getPositionLabel, POSITION_TONE } from "@/domain/positionTone";

describe("POSITION_TONE", () => {
  it("gives get the green tint, text and dot", () => {
    expect(POSITION_TONE.get).toEqual({
      tint: "bg-get-100",
      text: "text-get-600",
      dot: "#2E7A4C",
    });
  });

  it("gives owe the red tint, text and dot", () => {
    expect(POSITION_TONE.owe).toEqual({
      tint: "bg-owe-100",
      text: "text-owe-600",
      dot: "#B83A26",
    });
  });

  it("gives square the gold tint, text and dot", () => {
    expect(POSITION_TONE.square).toEqual({
      tint: "bg-shine-100",
      text: "text-shine-700",
      dot: "#E8B33E",
    });
  });
});

describe("getPositionLabel", () => {
  it("names each state", () => {
    expect(getPositionLabel("get")).toBe("You get back");
    expect(getPositionLabel("owe")).toBe("You owe");
    expect(getPositionLabel("square")).toBe("All square");
  });
});
