import { fetchRate } from "../fetchRate";

const params = { paid: "EUR", trip: "JPY", date: "2026-12-07" };

function respond(status: number, body: unknown) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as Response);
}

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

afterEach(() => {
  jest.useRealTimers();
});

describe("fetchRate", () => {
  it("returns the rate on a 200 and asks for the pair and date", async () => {
    fetchMock.mockReturnValue(
      respond(200, {
        date: "2026-12-07",
        base: "EUR",
        quote: "JPY",
        rate: 174.18,
      }),
    );

    await expect(fetchRate(params)).resolves.toEqual({
      kind: "ok",
      rate: 174.18,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.frankfurter.dev/v2/rate/EUR/JPY?date=2026-12-07",
      expect.objectContaining({ signal: expect.anything() }),
    );
  });

  it.each([
    ["a 422", () => respond(422, { status: 422, message: "invalid" })],
    ["a 404", () => respond(404, {})],
    ["a network error", () => Promise.reject(new TypeError("offline"))],
    ["a zero rate", () => respond(200, { rate: 0 })],
    ["a text rate", () => respond(200, { rate: "x" })],
    [
      "a body that isn't JSON",
      () =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.reject(new SyntaxError("bad")),
        } as Response),
    ],
  ])("fails on %s", async (_, response) => {
    fetchMock.mockImplementation(response);

    await expect(fetchRate(params)).resolves.toEqual({ kind: "failed" });
  });

  it("aborts and fails after 5 s when the fetch never settles", async () => {
    jest.useFakeTimers();
    let signal: AbortSignal | undefined;
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_, reject) => {
          signal = init.signal ?? undefined;
          signal?.addEventListener("abort", () => reject(new Error("Aborted")));
        }),
    );

    const result = fetchRate(params);
    jest.advanceTimersByTime(4999);
    expect(signal?.aborted).toBe(false);
    jest.advanceTimersByTime(1);

    await expect(result).resolves.toEqual({ kind: "failed" });
    expect(signal?.aborted).toBe(true);
  });
});
