/** @jest-environment node */
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";

import {
  getAllPhotoFileNames,
  getPhotosByTripId,
  insertExpensePhoto,
  removeExpensePhoto,
} from "../expensePhotos";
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

function seedTripWithExpense(tripId: string, expenseId: string): void {
  mockDb
    .insert(schema.trips)
    .values({ id: tripId, name: `Trip ${tripId}`, currencyCode: "USD" })
    .run();
  mockDb
    .insert(schema.members)
    .values({
      id: `m-${tripId}`,
      tripId,
      name: "Ana",
      memberColor: "sand",
    })
    .run();
  mockDb
    .insert(schema.expenses)
    .values({
      id: expenseId,
      tripId,
      paidByMemberId: `m-${tripId}`,
      amount: 10,
      activityId: "food",
      date: "2026-10-12",
      splitMethod: "equally",
    })
    .run();
}

describe("insertExpensePhoto", () => {
  it("adds photos at positions 0, 1 and 2, then refuses a fourth", async () => {
    seedTripWithExpense("t1", "e1");

    const results = [];
    for (const id of ["p0", "p1", "p2", "p3"]) {
      results.push(
        await insertExpensePhoto({
          id,
          expenseId: "e1",
          fileName: `${id}.jpg`,
        }),
      );
    }

    expect(results).toEqual([
      { kind: "added", position: 0 },
      { kind: "added", position: 1 },
      { kind: "added", position: 2 },
      { kind: "full" },
    ]);
    const rows = mockDb.select().from(schema.expensePhotos).all();
    expect(rows.map((r) => [r.id, r.position])).toEqual([
      ["p0", 0],
      ["p1", 1],
      ["p2", 2],
    ]);
  });

  it("gives not-found for an expense that is gone, and writes nothing", async () => {
    const result = await insertExpensePhoto({
      id: "p0",
      expenseId: "missing",
      fileName: "p0.jpg",
    });

    expect(result).toEqual({ kind: "not-found" });
    expect(mockDb.select().from(schema.expensePhotos).all()).toEqual([]);
  });

  it("writes no expense_revisions row", async () => {
    seedTripWithExpense("t1", "e1");

    await insertExpensePhoto({ id: "p0", expenseId: "e1", fileName: "p0.jpg" });

    expect(mockDb.select().from(schema.expenseRevisions).all()).toEqual([]);
  });
});

describe("getPhotosByTripId", () => {
  it("returns only the trip's photos, ordered by expense then position", async () => {
    seedTripWithExpense("t1", "e1");
    seedTripWithExpense("t2", "e2");
    await insertExpensePhoto({ id: "a0", expenseId: "e1", fileName: "a0.jpg" });
    await insertExpensePhoto({ id: "a1", expenseId: "e1", fileName: "a1.jpg" });
    await insertExpensePhoto({ id: "b0", expenseId: "e2", fileName: "b0.jpg" });

    const rows = await getPhotosByTripId("t1");

    expect(rows.map((r) => [r.id, r.position])).toEqual([
      ["a0", 0],
      ["a1", 1],
    ]);
  });
});

describe("removeExpensePhoto", () => {
  async function seedThree() {
    seedTripWithExpense("t1", "e1");
    for (const id of ["p0", "p1", "p2"]) {
      await insertExpensePhoto({ id, expenseId: "e1", fileName: `${id}.jpg` });
    }
  }
  const positions = () =>
    mockDb
      .select()
      .from(schema.expensePhotos)
      .orderBy(schema.expensePhotos.position)
      .all()
      .map((r) => [r.id, r.position]);

  it("closes up the positions after removing the first of three", async () => {
    await seedThree();

    const result = await removeExpensePhoto("p0");

    expect(result).toEqual({ kind: "removed", fileName: "p0.jpg" });
    expect(positions()).toEqual([
      ["p1", 0],
      ["p2", 1],
    ]);
  });

  it("leaves 0..n-2 after removing the last", async () => {
    await seedThree();

    await removeExpensePhoto("p2");

    expect(positions()).toEqual([
      ["p0", 0],
      ["p1", 1],
    ]);
  });

  it("gives not-found for an unknown id", async () => {
    await seedThree();

    expect(await removeExpensePhoto("nope")).toEqual({ kind: "not-found" });
    expect(positions()).toHaveLength(3);
  });

  it("writes no expense_revisions row", async () => {
    await seedThree();

    await removeExpensePhoto("p1");

    expect(mockDb.select().from(schema.expenseRevisions).all()).toEqual([]);
  });
});

describe("getAllPhotoFileNames", () => {
  it("returns every file name any row names, across trips", async () => {
    seedTripWithExpense("t1", "e1");
    seedTripWithExpense("t2", "e2");
    await insertExpensePhoto({ id: "a", expenseId: "e1", fileName: "a.jpg" });
    await insertExpensePhoto({ id: "b", expenseId: "e2", fileName: "b.heic" });

    expect((await getAllPhotoFileNames()).sort()).toEqual(["a.jpg", "b.heic"]);
  });

  it("returns an empty list with no photos", async () => {
    expect(await getAllPhotoFileNames()).toEqual([]);
  });
});
