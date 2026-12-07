/** @jest-environment node */
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";

import {
  getExchangeRate,
  getNewestExchangeRate,
  upsertExchangeRate,
} from "../exchangeRates";
import * as relations from "../relations";
import * as schema from "../schema";

const MIGRATIONS_FOLDER = path.resolve(__dirname, "../../../drizzle");

// An in-memory database with every migration applied
function freshDb() {
  const db = drizzle(new Database(":memory:"), {
    schema: { ...schema, ...relations },
  });
  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return db;
}

// `jest.mock` hoists above the imports, and `mock`-prefixed variables may be read lazily
let mockDb = freshDb();
jest.mock("../client", () => ({
  get db() {
    return mockDb;
  },
}));

beforeEach(() => {
  mockDb = freshDb();
});

describe("upsertExchangeRate", () => {
  it("replaces the row for the same pair and date", async () => {
    const key = {
      paidCurrencyCode: "EUR",
      tripCurrencyCode: "JPY",
      date: "2026-12-07",
    };
    await upsertExchangeRate({ ...key, rate: 174.18, fetchedAt: 1000 });
    await upsertExchangeRate({ ...key, rate: 175.02, fetchedAt: 2000 });

    const rows = mockDb.select().from(schema.exchangeRates).all();
    expect(rows).toEqual([{ ...key, rate: 175.02, fetchedAt: 2000 }]);
  });
});

describe("getExchangeRate", () => {
  it("returns the row for the pair and date, or null", async () => {
    await upsertExchangeRate({
      paidCurrencyCode: "EUR",
      tripCurrencyCode: "JPY",
      date: "2026-12-07",
      rate: 174.18,
      fetchedAt: 1000,
    });

    await expect(
      getExchangeRate({ paid: "EUR", trip: "JPY", date: "2026-12-07" }),
    ).resolves.toEqual({ date: "2026-12-07", rate: 174.18, fetchedAt: 1000 });
    await expect(
      getExchangeRate({ paid: "EUR", trip: "JPY", date: "2026-12-06" }),
    ).resolves.toBeNull();
    await expect(
      getExchangeRate({ paid: "JPY", trip: "EUR", date: "2026-12-07" }),
    ).resolves.toBeNull();
  });
});

describe("getNewestExchangeRate", () => {
  it("returns the pair's latest date and ignores other pairs", async () => {
    const eur = { paidCurrencyCode: "EUR", tripCurrencyCode: "JPY" };
    await upsertExchangeRate({
      ...eur,
      date: "2026-10-10",
      rate: 177.52,
      fetchedAt: 1,
    });
    await upsertExchangeRate({
      ...eur,
      date: "2026-12-06",
      rate: 174.06,
      fetchedAt: 2,
    });
    await upsertExchangeRate({
      paidCurrencyCode: "USD",
      tripCurrencyCode: "JPY",
      date: "2026-12-07",
      rate: 150.1,
      fetchedAt: 3,
    });

    await expect(
      getNewestExchangeRate({ paid: "EUR", trip: "JPY" }),
    ).resolves.toEqual({ date: "2026-12-06", rate: 174.06, fetchedAt: 2 });
    await expect(
      getNewestExchangeRate({ paid: "THB", trip: "JPY" }),
    ).resolves.toBeNull();
  });
});
