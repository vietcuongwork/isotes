import { ACTIVITIES } from "@/domain/activities";
import { CURRENCY_OPTIONS } from "@/domain/currencies";
import {
  getExchangeRate,
  getNewestExchangeRate,
  upsertExchangeRate,
} from "@/db/exchangeRates";
import { useExpenseSheetStore } from "@/stores/useExpenseSheetStore";
import { Expense } from "@/types/TExpense";
import { fetchRate, FetchRateResult } from "../fetchRate";
import { refreshStartingRate } from "../refreshStartingRate";

jest.mock("@/db/exchangeRates", () => ({
  upsertExchangeRate: jest.fn(() => Promise.resolve()),
  getExchangeRate: jest.fn(() => Promise.resolve(null)),
  getNewestExchangeRate: jest.fn(() => Promise.resolve(null)),
}));
jest.mock("../fetchRate", () => ({ fetchRate: jest.fn() }));
jest.mock("@marceloterreiro/flash-calendar", () => ({
  toDateId: () => "2026-12-07",
}));

const NOW = 5000;
const fetchRateMock = jest.mocked(fetchRate);
const upsertMock = jest.mocked(upsertExchangeRate);
const getCachedMock = jest.mocked(getExchangeRate);
const getNewestMock = jest.mocked(getNewestExchangeRate);
const state = () => useExpenseSheetStore.getState();
const currency = (code: string) => {
  const found = CURRENCY_OPTIONS.find((c) => c.code === code);
  if (!found) throw new Error(`no currency ${code}`);
  return found;
};
// A saved euro expense at 160, so the trip's last euro rate is 160
const euroExpense: Expense = {
  id: "e1",
  tripId: "t1",
  paidByMemberId: "you",
  amount: 1600,
  description: "",
  activity: ACTIVITIES[0],
  date: "2026-12-01",
  splitMethod: "equally",
  createdAt: 1,
  splits: [],
  paid: { currency: currency("EUR"), amount: 10, rate: 160 },
};

beforeEach(() => {
  jest.clearAllMocks();
  getCachedMock.mockResolvedValue(null);
  getNewestMock.mockResolvedValue(null);
  jest.spyOn(Date, "now").mockReturnValue(NOW);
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

    const expected = { kind: "fetched", date: "2026-12-07", fetchedAt: NOW };
    expect(source).toEqual(expected);
    expect(getCachedMock).toHaveBeenCalledWith({
      paid: "EUR",
      trip: "JPY",
      date: "2026-12-07",
    });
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
      fetchedAt: NOW,
    });
    expect(state().rateInput).toBe("174.18");
    expect(state().rateSource).toEqual(expected);
  });

  it("uses a fresh cached row without fetching", async () => {
    getCachedMock.mockResolvedValue({
      date: "2026-12-07",
      rate: 175.02,
      fetchedAt: NOW - 60_000,
    });
    state().setPaidCurrency(currency("EUR"), "");

    const source = await refreshStartingRate();

    expect(fetchRateMock).not.toHaveBeenCalled();
    expect(upsertMock).not.toHaveBeenCalled();
    expect(source).toEqual({
      kind: "fetched",
      date: "2026-12-07",
      fetchedAt: NOW - 60_000,
    });
    expect(state().rateInput).toBe("175.02");
  });

  it("falls back to the newest cached row when the fetch fails", async () => {
    fetchRateMock.mockResolvedValue({ kind: "failed" });
    getNewestMock.mockResolvedValue({
      date: "2026-10-10",
      rate: 161.4,
      fetchedAt: 1,
    });
    state().setExpenses([euroExpense]);
    state().setPaidCurrency(currency("EUR"), "");

    const source = await refreshStartingRate();

    expect(getNewestMock).toHaveBeenCalledWith({ paid: "EUR", trip: "JPY" });
    expect(source).toEqual({ kind: "cached", date: "2026-10-10" });
    expect(state().rateInput).toBe("161.4");
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("falls back to the trip's last rate with no cached row", async () => {
    fetchRateMock.mockResolvedValue({ kind: "failed" });
    state().setExpenses([euroExpense]);
    state().setPaidCurrency(currency("EUR"), "");

    const source = await refreshStartingRate();

    expect(source).toEqual({ kind: "trip" });
    expect(state().rateInput).toBe("160");
  });

  it("applies none with no cached row and no trip rate", async () => {
    fetchRateMock.mockResolvedValue({ kind: "failed" });
    state().setExpenses([euroExpense]);
    state().setPaidCurrency(currency("THB"), "");

    const source = await refreshStartingRate();

    expect(source).toEqual({ kind: "none" });
    expect(state().rateInput).toBe("");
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

  it("drops the first result when the date changes mid-fetch, but caches it", async () => {
    let settleFirst: (r: FetchRateResult) => void = () => {};
    fetchRateMock
      .mockReturnValueOnce(new Promise((resolve) => (settleFirst = resolve)))
      .mockResolvedValueOnce({ kind: "ok", rate: 173.5 });

    state().setPaidCurrency(currency("EUR"), "");
    const first = refreshStartingRate();
    state().setDate("2026-12-06");
    const second = await refreshStartingRate();
    settleFirst({ kind: "ok", rate: 174.18 });

    await expect(first).resolves.toBeNull();
    expect(second).toMatchObject({ kind: "fetched", date: "2026-12-06" });
    expect(state().rateInput).toBe("173.5");
    expect(upsertMock).toHaveBeenCalledWith(
      expect.objectContaining({ date: "2026-12-07", rate: 174.18 }),
    );
  });
});
