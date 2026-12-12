import { getOrphanFileNames, photoFileName } from "../photoNames";

describe("photoFileName", () => {
  it("names a jpeg, a png and a heic by the picked mime type", () => {
    expect(photoFileName("a", "image/jpeg")).toBe("a.jpg");
    expect(photoFileName("a", "image/png")).toBe("a.png");
    expect(photoFileName("a", "image/heic")).toBe("a.heic");
  });

  it("falls back to jpg for null, undefined or an unknown type", () => {
    expect(photoFileName("a", null)).toBe("a.jpg");
    expect(photoFileName("a", undefined)).toBe("a.jpg");
    expect(photoFileName("a", "image/webp")).toBe("a.jpg");
  });
});

describe("getOrphanFileNames", () => {
  it("keeps a file a row names and returns one no row names", () => {
    expect(getOrphanFileNames(["a.jpg", "stray.jpg"], ["a.jpg"])).toEqual([
      "stray.jpg",
    ]);
  });

  it("returns nothing for an empty folder", () => {
    expect(getOrphanFileNames([], ["a.jpg"])).toEqual([]);
  });
});
