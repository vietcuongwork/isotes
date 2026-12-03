/** @jest-environment node */
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";

import {
  deleteExpense,
  getExpensesByTripId,
  insertExpenseWithSplits,
} from "../expenses";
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
});

function seedExpense(
  tripId: string,
  memberId: string,
  id: string,
  date: string,
  createdAt: number,
): void {
  mockDb
    .insert(schema.expenses)
    .values({
      id,
      tripId,
      paidByMemberId: memberId,
      amount: 10,
      activityId: "food",
      date,
      splitMethod: "equally",
      createdAt,
    })
    .run();
  mockDb
    .insert(schema.expenseSplits)
    .values({
      id: `${id}-split`,
      expenseId: id,
      memberId,
      individualAmount: 10,
    })
    .run();
}

describe("getExpensesByTripId", () => {
  it("returns the trip's expenses newest date first, then newest createdAt, with their splits", async () => {
    for (const id of ["t1", "t2"]) {
      mockDb
        .insert(schema.trips)
        .values({ id, name: `Trip ${id}`, currencyCode: "USD" })
        .run();
      mockDb
        .insert(schema.members)
        .values({
          id: `m-${id}`,
          tripId: id,
          name: "Ana",
          memberColor: "sand",
        })
        .run();
    }
    seedExpense("t1", "m-t1", "e-old", "2026-10-12", 100);
    seedExpense("t1", "m-t1", "e-new", "2026-10-12", 200);
    seedExpense("t1", "m-t1", "e-later", "2026-10-14", 50);
    seedExpense("t2", "m-t2", "e-other-trip", "2026-10-20", 300);

    const rows = await getExpensesByTripId("t1");

    expect(rows.map((r) => r.id)).toEqual(["e-later", "e-new", "e-old"]);
    expect(rows.map((r) => r.splits.map((s) => s.id))).toEqual([
      ["e-later-split"],
      ["e-new-split"],
      ["e-old-split"],
    ]);
  });
});

function seedTrip(id: string): void {
  mockDb
    .insert(schema.trips)
    .values({ id, name: `Trip ${id}`, currencyCode: "USD" })
    .run();
  mockDb
    .insert(schema.members)
    .values({ id: `m-${id}`, tripId: id, name: "Ana", memberColor: "sand" })
    .run();
}

describe("deleteExpense", () => {
  it("removes the expense and its splits and leaves other expenses alone", async () => {
    seedTrip("t1");
    seedTrip("t2");
    seedExpense("t1", "m-t1", "e-a", "2026-10-12", 100);
    seedExpense("t1", "m-t1", "e-b", "2026-10-13", 200);
    seedExpense("t2", "m-t2", "e-c", "2026-10-14", 300);

    const result = await deleteExpense("e-a");

    expect(result).toEqual({ kind: "deleted" });
    expect(
      mockDb
        .select()
        .from(schema.expenses)
        .all()
        .map((r) => r.id)
        .sort(),
    ).toEqual(["e-b", "e-c"]);
    expect(
      mockDb
        .select()
        .from(schema.expenseSplits)
        .all()
        .map((r) => r.expenseId)
        .sort(),
    ).toEqual(["e-b", "e-c"]);
  });

  it("returns not-found and changes no row for an unknown id", async () => {
    seedTrip("t1");
    seedExpense("t1", "m-t1", "e-a", "2026-10-12", 100);

    const result = await deleteExpense("missing");

    expect(result).toEqual({ kind: "not-found" });
    expect(mockDb.select().from(schema.expenses).all()).toHaveLength(1);
    expect(mockDb.select().from(schema.expenseSplits).all()).toHaveLength(1);
  });
});

describe("insertExpenseWithSplits", () => {
  const data = {
    tripId: "t1",
    paidByMemberId: "m-t1",
    amount: 10,
    activityId: "food",
    date: "2026-10-12",
    splitMethod: "equally" as const,
  };

  it("returns the id and writes the expense and every split", async () => {
    seedTrip("t1");
    mockDb
      .insert(schema.members)
      .values({ id: "m-b", tripId: "t1", name: "Ben", memberColor: "sand" })
      .run();

    const id = await insertExpenseWithSplits(data, [
      { memberId: "m-t1", individualAmount: 6 },
      { memberId: "m-b", individualAmount: 4 },
    ]);

    expect(
      mockDb
        .select()
        .from(schema.expenses)
        .all()
        .map((r) => r.id),
    ).toEqual([id]);
    expect(
      mockDb
        .select()
        .from(schema.expenseSplits)
        .all()
        .map((r) => [r.expenseId, r.memberId, r.individualAmount])
        .sort(),
    ).toEqual([
      [id, "m-b", 4],
      [id, "m-t1", 6],
    ]);
  });

  it("leaves no expense row when a split row fails", async () => {
    seedTrip("t1");

    await expect(
      insertExpenseWithSplits(data, [
        { memberId: "m-t1", individualAmount: null as never },
      ]),
    ).rejects.toThrow();

    expect(mockDb.select().from(schema.expenses).all()).toHaveLength(0);
  });
});
