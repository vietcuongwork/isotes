import { InsertExpensePhotoResult } from "@/db/expensePhotos";

import { savePickedPhotos } from "../savePickedPhotos";

type Deps = Parameters<typeof savePickedPhotos>[0]["deps"];

// Every dep is a jest.fn so a test can read its calls; `over` swaps one in
function makeDeps(over: Partial<{ [K in keyof Deps]: jest.Mock }> = {}) {
  let n = 0;
  return {
    newId: jest.fn(() => `id${++n}`),
    copy: jest.fn(async () => {}),
    insert: jest.fn(async (): Promise<InsertExpensePhotoResult> => ({
      kind: "added",
      position: 0,
    })),
    remove: jest.fn(),
    ...over,
  };
}

const assets = [
  { uri: "file:///a.jpg", mimeType: "image/jpeg" },
  { uri: "file:///b.png", mimeType: "image/png" },
];

describe("savePickedPhotos", () => {
  it("saves two photos in pick order, named by id and mime type", async () => {
    const deps = makeDeps();

    const result = await savePickedPhotos({ expenseId: "e1", assets, deps });

    expect(result).toEqual({ saved: 2, failed: 0 });
    expect(deps.copy.mock.calls).toEqual([
      ["file:///a.jpg", "id1.jpg"],
      ["file:///b.png", "id2.png"],
    ]);
    expect(deps.insert.mock.calls).toEqual([
      [{ id: "id1", expenseId: "e1", fileName: "id1.jpg" }],
      [{ id: "id2", expenseId: "e1", fileName: "id2.png" }],
    ]);
    expect(deps.remove).not.toHaveBeenCalled();
  });

  it("adds no row for a failed copy, cleans its file, and still saves the next photo", async () => {
    const deps = makeDeps({
      copy: jest
        .fn()
        .mockRejectedValueOnce(new Error("disk full"))
        .mockResolvedValue(undefined),
    });

    const result = await savePickedPhotos({ expenseId: "e1", assets, deps });

    expect(result).toEqual({ saved: 1, failed: 1 });
    expect(deps.insert).toHaveBeenCalledTimes(1);
    expect(deps.insert).toHaveBeenCalledWith(
      expect.objectContaining({ id: "id2" }),
    );
    expect(deps.remove).toHaveBeenCalledWith(["id1.jpg"]);
  });

  it("removes the copied file when the expense is full or gone", async () => {
    const deps = makeDeps({
      insert: jest.fn().mockResolvedValue({ kind: "full" }),
    });

    const result = await savePickedPhotos({
      expenseId: "e1",
      assets: [assets[0]],
      deps,
    });

    expect(result).toEqual({ saved: 0, failed: 1 });
    expect(deps.remove).toHaveBeenCalledWith(["id1.jpg"]);
  });

  it("removes the copied file when the insert throws", async () => {
    const deps = makeDeps({
      insert: jest.fn().mockRejectedValue(new Error("db")),
    });

    const result = await savePickedPhotos({
      expenseId: "e1",
      assets: [assets[0]],
      deps,
    });

    expect(result).toEqual({ saved: 0, failed: 1 });
    expect(deps.remove).toHaveBeenCalledWith(["id1.jpg"]);
  });

  it("calls onStart and onSettle once per asset, even for a failure", async () => {
    const deps = makeDeps({
      copy: jest.fn().mockRejectedValue(new Error("x")),
    });
    const onStart = jest.fn();
    const onSettle = jest.fn();

    await savePickedPhotos({
      expenseId: "e1",
      assets,
      deps,
      onStart,
      onSettle,
    });

    expect(onStart.mock.calls).toEqual([["id1"], ["id2"]]);
    expect(onSettle.mock.calls).toEqual([["id1"], ["id2"]]);
  });
});
