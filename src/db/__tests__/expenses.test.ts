/** @jest-environment node */
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";

import { getExpensesByTripId } from "../expenses";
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
