/** @jest-environment node */
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";

import { deleteExpense } from "../expenses";
import { deletePayment, getPaymentsByTripId, insertPayment } from "../payments";
import * as relations from "../relations";
import * as schema from "../schema";

const MIGRATIONS_FOLDER = path.resolve(__dirname, "../../../drizzle");

// An in-memory database with every migration applied, and the relations so `db.query` works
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

// Node's global `crypto` stands in for the native module
jest.mock("expo-crypto", () => ({ randomUUID: () => crypto.randomUUID() }));

beforeEach(() => {
  mockDb = freshDb();
  mockDb
    .insert(schema.trips)
    .values({ id: "t1", name: "Trip", currencyCode: "JPY" })
    .run();
  mockDb
    .insert(schema.members)
    .values([
      { id: "m-you", tripId: "t1", name: "You", memberColor: "sand" },
      { id: "m-tom", tripId: "t1", name: "Tom", memberColor: "olive" },
    ])
    .run();
});

const tomPaysYou = {
  tripId: "t1",
  fromMemberId: "m-tom",
  toMemberId: "m-you",
  amount: 9200,
  method: "cash" as const,
  note: "Taxi money",
  date: "2026-12-09",
};

describe("insertPayment", () => {
  it("saves one row with every field and returns it", async () => {
    const saved = await insertPayment(tomPaysYou);

    const rows = await getPaymentsByTripId("t1");
    expect(rows).toHaveLength(1);
    expect(saved).toEqual({
      ...tomPaysYou,
      id: rows[0].id,
      createdAt: rows[0].createdAt,
    });
    expect(rows[0]).toMatchObject(tomPaysYou);
  });
});

describe("getPaymentsByTripId", () => {
  it("lists the newest date first, then the newest save", async () => {
    await insertPayment({ ...tomPaysYou, note: "old", date: "2026-12-01" });
    await insertPayment({ ...tomPaysYou, note: "late", date: "2026-12-08" });
    mockDb
      .insert(schema.payments)
      .values({
        ...tomPaysYou,
        id: "p-same-day-later",
        note: "same day, saved later",
        date: "2026-12-01",
        createdAt: 4102444800,
      })
      .run();

    const rows = await getPaymentsByTripId("t1");

    expect(rows.map((r) => r.note)).toEqual([
      "late",
      "same day, saved later",
      "old",
    ]);
  });
});

describe("deletePayment", () => {
  it("deletes the payment, then reports it gone", async () => {
    const saved = await insertPayment(tomPaysYou);

    expect(await deletePayment(saved.id)).toEqual({ kind: "deleted" });
    expect(await getPaymentsByTripId("t1")).toEqual([]);
    expect(await deletePayment(saved.id)).toEqual({ kind: "not-found" });
  });
});

describe("deleteExpense", () => {
  it("leaves the trip's payments untouched", async () => {
    mockDb
      .insert(schema.expenses)
      .values({
        id: "e1",
        tripId: "t1",
        paidByMemberId: "m-you",
        amount: 18400,
        activityId: "food",
        date: "2026-12-08",
        splitMethod: "equally",
      })
      .run();
    await insertPayment(tomPaysYou);

    await deleteExpense("e1");

    expect(await getPaymentsByTripId("t1")).toHaveLength(1);
  });
});
