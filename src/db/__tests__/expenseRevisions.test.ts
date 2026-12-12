/** @jest-environment node */
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";

import {
  getRevisionCountsByTripId,
  getRevisionsByExpenseId,
} from "../expenseRevisions";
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

function seedExpense(tripId: string, id: string): void {
  mockDb
    .insert(schema.trips)
    .values({ id: tripId, name: tripId, currencyCode: "USD" })
    .onConflictDoNothing()
    .run();
  mockDb
    .insert(schema.members)
    .values({ id: `m-${tripId}`, tripId, name: "Ana", memberColor: "sand" })
    .onConflictDoNothing()
    .run();
  mockDb
    .insert(schema.expenses)
    .values({
      id,
      tripId,
      paidByMemberId: `m-${tripId}`,
      amount: 10,
      activityId: "food",
      date: "2026-10-12",
      splitMethod: "equally",
    })
    .run();
}

function seedRevision(id: string, expenseId: string, createdAt: number): void {
  mockDb
    .insert(schema.expenseRevisions)
    .values({ id, expenseId, createdAt, snapshot: { id } })
    .run();
}

describe("getRevisionsByExpenseId", () => {
  it("returns the expense's revisions oldest first, insertion order on a tie", async () => {
    seedExpense("t1", "e-a");
    seedExpense("t1", "e-b");
    seedRevision("r-late", "e-a", 200);
    seedRevision("r-z", "e-a", 100);
    seedRevision("r-a", "e-a", 100);
    seedRevision("r-other", "e-b", 50);

    const rows = await getRevisionsByExpenseId("e-a");

    expect(rows.map((r) => r.id)).toEqual(["r-z", "r-a", "r-late"]);
    expect(rows[0].snapshot).toEqual({ id: "r-z" });
  });
});

describe("getRevisionCountsByTripId", () => {
  it("counts per expense, only for the trip's expenses", async () => {
    seedExpense("t1", "e-a");
    seedExpense("t1", "e-b");
    seedExpense("t1", "e-unedited");
    seedExpense("t2", "e-c");
    seedRevision("r1", "e-a", 1);
    seedRevision("r2", "e-a", 2);
    seedRevision("r3", "e-b", 3);
    seedRevision("r4", "e-c", 4);

    const rows = await getRevisionCountsByTripId("t1");

    expect(rows.sort((a, b) => a.expenseId.localeCompare(b.expenseId))).toEqual(
      [
        { expenseId: "e-a", count: 2, lastAt: 2 },
        { expenseId: "e-b", count: 1, lastAt: 3 },
      ],
    );
  });
});
