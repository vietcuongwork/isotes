import { CURRENCY_OPTIONS } from "@/domain/currencies";
import {
  getDefaultCurrency,
  getRecentCurrencies,
} from "@/features/createTrip/helpers/currencyHelpers";

describe("getDefaultCurrency", () => {
  it("gives US Dollar when there are no trips", () => {
    expect(getDefaultCurrency([], CURRENCY_OPTIONS)).toEqual({
      name: "US Dollar",
      code: "USD",
      symbol: "$",
      decimalDigits: 2,
    });
  });

  it("gives the newest trip's currency", () => {
    // codes arrive newest trip first
    expect(getDefaultCurrency(["VND", "AUD"], CURRENCY_OPTIONS).name).toBe(
      "Vietnamese Dong",
    );
  });

  it("skips a newest trip whose code isn't a known currency", () => {
    expect(getDefaultCurrency(["XYZ", "JPY"], CURRENCY_OPTIONS).name).toBe(
      "Japanese Yen",
    );
  });

  it("gives US Dollar when no trip has a known code", () => {
    expect(getDefaultCurrency(["XYZ", "ABC"], CURRENCY_OPTIONS).code).toBe(
      "USD",
    );
  });
});

describe("getRecentCurrencies", () => {
  it("gives none when there are no trips", () => {
    expect(getRecentCurrencies([], CURRENCY_OPTIONS, 3)).toEqual([]);
  });

  it("gives each trip currency once, newest trip first", () => {
    // codes arrive newest trip first
    const recent = getRecentCurrencies(
      ["VND", "AUD", "VND", "AUD"],
      CURRENCY_OPTIONS,
      3,
    );

    expect(recent.map((currency) => currency.name)).toEqual([
      "Vietnamese Dong",
      "Australian Dollar",
    ]);
  });

  it("stops at the limit", () => {
    const recent = getRecentCurrencies(
      ["JPY", "EUR", "VND", "AUD"],
      CURRENCY_OPTIONS,
      3,
    );

    expect(recent.map((currency) => currency.code)).toEqual([
      "JPY",
      "EUR",
      "VND",
    ]);
  });

  it("skips a trip whose code isn't a known currency", () => {
    const recent = getRecentCurrencies(
      ["XYZ", "EUR", "ABC", "JPY", "VND"],
      CURRENCY_OPTIONS,
      3,
    );

    expect(recent.map((currency) => currency.code)).toEqual([
      "EUR",
      "JPY",
      "VND",
    ]);
  });

  it("gives fewer than the limit when trips use fewer currencies", () => {
    const recent = getRecentCurrencies(
      ["EUR", "XYZ", "EUR"],
      CURRENCY_OPTIONS,
      3,
    );

    expect(recent.map((currency) => currency.code)).toEqual(["EUR"]);
  });
});
