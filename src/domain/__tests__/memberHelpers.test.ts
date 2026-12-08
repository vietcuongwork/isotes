import { getOwnerId, sortOwnerFirst } from "@/domain/memberHelpers";

describe("getOwnerId", () => {
  it("returns the owner's id among several members", () => {
    const members = [
      { id: "a", isOwner: false },
      { id: "you", isOwner: true },
      { id: "b", isOwner: false },
    ];
    expect(getOwnerId(members)).toBe("you");
  });

  it("returns an empty string when no member is the owner", () => {
    expect(getOwnerId([{ id: "a", isOwner: false }])).toBe("");
  });

  it("returns an empty string for an empty list", () => {
    expect(getOwnerId([])).toBe("");
  });
});

describe("sortOwnerFirst", () => {
  it("puts You first and keeps the others in their order, without changing the input", () => {
    const members = [
      { id: "mai", isOwner: false },
      { id: "you", isOwner: true },
      { id: "linh", isOwner: false },
    ];
    expect(sortOwnerFirst(members).map((m) => m.id)).toEqual([
      "you",
      "mai",
      "linh",
    ]);
    expect(members.map((m) => m.id)).toEqual(["mai", "you", "linh"]);
  });
});
