import {
  guardInFlight,
  shareInsightsImage,
  type ShareSteps,
} from "@/features/insights/shareCard/helpers/shareInsightsImage";

const BYTES = new Uint8Array([1, 2, 3]);

function makeSteps(overrides: Partial<ShareSteps> = {}) {
  const calls: string[] = [];
  const steps: ShareSteps = {
    render: jest.fn(async () => {
      calls.push("render");
      return BYTES;
    }),
    write: jest.fn(async () => {
      calls.push("write");
      return "file:///cache/insights-1.png";
    }),
    share: jest.fn(async () => {
      calls.push("share");
    }),
    isCancelled: () => false,
    ...overrides,
  };
  return { steps, calls };
}

describe("shareInsightsImage", () => {
  it("runs render, write and share once each, in order", async () => {
    const { steps, calls } = makeSteps();
    await expect(shareInsightsImage(steps)).resolves.toBe("shared");
    expect(calls).toEqual(["render", "write", "share"]);
    expect(steps.write).toHaveBeenCalledWith(BYTES);
    expect(steps.share).toHaveBeenCalledWith("file:///cache/insights-1.png");
  });

  it("returns failed and skips later steps when render throws", async () => {
    const { steps } = makeSteps({
      render: jest.fn(async () => {
        throw new Error("render");
      }),
    });
    await expect(shareInsightsImage(steps)).resolves.toBe("failed");
    expect(steps.write).not.toHaveBeenCalled();
    expect(steps.share).not.toHaveBeenCalled();
  });

  it("returns failed and skips share when write throws", async () => {
    const { steps } = makeSteps({
      write: jest.fn(async () => {
        throw new Error("write");
      }),
    });
    await expect(shareInsightsImage(steps)).resolves.toBe("failed");
    expect(steps.share).not.toHaveBeenCalled();
  });

  it("returns failed when share throws", async () => {
    const { steps } = makeSteps({
      share: jest.fn(async () => {
        throw new Error("share");
      }),
    });
    await expect(shareInsightsImage(steps)).resolves.toBe("failed");
  });

  it("returns cancelled after render without writing or sharing", async () => {
    let cancelled = false;
    const { steps } = makeSteps({
      render: jest.fn(async () => {
        cancelled = true;
        return BYTES;
      }),
      isCancelled: () => cancelled,
    });
    await expect(shareInsightsImage(steps)).resolves.toBe("cancelled");
    expect(steps.write).not.toHaveBeenCalled();
    expect(steps.share).not.toHaveBeenCalled();
  });

  it("returns cancelled after write without sharing", async () => {
    let cancelled = false;
    const { steps } = makeSteps({
      write: jest.fn(async () => {
        cancelled = true;
        return "file:///x.png";
      }),
      isCancelled: () => cancelled,
    });
    await expect(shareInsightsImage(steps)).resolves.toBe("cancelled");
    expect(steps.share).not.toHaveBeenCalled();
  });
});

describe("guardInFlight", () => {
  it("returns busy to a call made while the last one is pending", async () => {
    let release!: () => void;
    const run = jest.fn(
      () =>
        new Promise<string>((resolve) => {
          release = () => resolve("done");
        }),
    );
    const guarded = guardInFlight(run);
    const first = guarded();
    await expect(guarded()).resolves.toBe("busy");
    expect(run).toHaveBeenCalledTimes(1);
    release();
    await expect(first).resolves.toBe("done");
  });

  it("runs again once the first call settles", async () => {
    const run = jest.fn(async () => "ok");
    const guarded = guardInFlight(run);
    await guarded();
    await expect(guarded()).resolves.toBe("ok");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("runs again after the first call threw", async () => {
    const run = jest
      .fn<Promise<string>, []>()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce("ok");
    const guarded = guardInFlight(run);
    await expect(guarded()).rejects.toThrow("boom");
    await expect(guarded()).resolves.toBe("ok");
  });
});
