import { CURRENCY_OPTIONS } from "@/domain/currencies";
import { upsertExchangeRate } from "@/db/exchangeRates";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { fetchRate, FetchRateResult } from "../fetchRate";
import { refreshStartingRate } from "../refreshStartingRate";

jest.mock("@/db/exchangeRates", () => ({
  upsertExchangeRate: jest.fn(() => Promise.resolve()),
}));
jest.mock("../fetchRate", () => ({ fetchRate: jest.fn() }));
jest.mock("@marceloterreiro/flash-calendar", () => ({
  toDateId: () => "2026-12-07",
}));

const fetchRateMock = jest.mocked(fetchRate);
const upsertMock = jest.mocked(upsertExchangeRate);
const state = () => useExpenseSheetStore.getState();
const currency = (code: string) => {
  const found = CURRENCY_OPTIONS.find((c) => c.code === code);
  if (!found) throw new Error(`no currency ${code}`);
  return found;
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Date, "now").mockReturnValue(5000);
  state().reset();
  state().setCurrency(currency("JPY"));
  state().setDate("2026-12-07");
});

describe("refreshStartingRate", () => {
  it("does nothing with no paid currency", async () => {
    await expect(refreshStartingRate()).resolves.toBeNull();
    expect(fetchRateMock).not.toHaveBeenCalled();
  });

  it("fetches, caches and applies a fetched rate", async () => {
    fetchRateMock.mockResolvedValue({ kind: "ok", rate: 174.18 });
    state().setPaidCurrency(currency("EUR"), "");

    const source = await refreshStartingRate();

    const expected = { kind: "fetched", date: "2026-12-07", fetchedAt: 5000 };
    expect(source).toEqual(expected);
    expect(fetchRateMock).toHaveBeenCalledWith({
      paid: "EUR",
      trip: "JPY",
      date: "2026-12-07",
    });
    expect(upsertMock).toHaveBeenCalledWith({
      paidCurrencyCode: "EUR",
      tripCurrencyCode: "JPY",
      date: "2026-12-07",
      rate: 174.18,
      fetchedAt: 5000,
    });
    expect(state().rateInput).toBe("174.18");
    expect(state().rateSource).toEqual(expected);
  });

  it("asks for today's rate for a future date", async () => {
    fetchRateMock.mockResolvedValue({ kind: "failed" });
    state().setDate("2026-12-09");
    state().setPaidCurrency(currency("EUR"), "");

    await refreshStartingRate();

    expect(fetchRateMock).toHaveBeenCalledWith(
      expect.objectContaining({ date: "2026-12-07" }),
    );
  });

  it("drops the first result when the currency switches mid-fetch, but caches it", async () => {
    let settleFirst: (r: FetchRateResult) => void = () => {};
    fetchRateMock
      .mockReturnValueOnce(new Promise((resolve) => (settleFirst = resolve)))
      .mockResolvedValueOnce({ kind: "ok", rate: 35.2 });

    state().setPaidCurrency(currency("EUR"), "");
    const first = refreshStartingRate();
    state().setPaidCurrency(currency("USD"), "");
    const second = await refreshStartingRate();
    settleFirst({ kind: "ok", rate: 174.18 });

    await expect(first).resolves.toBeNull();
    expect(second?.kind).toBe("fetched");
    expect(state().rateInput).toBe("35.2");
    expect(upsertMock).toHaveBeenCalledWith(
      expect.objectContaining({ paidCurrencyCode: "EUR", rate: 174.18 }),
    );
  });
});
