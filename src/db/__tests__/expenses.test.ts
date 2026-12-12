/** @jest-environment node */
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";

import {
  deleteExpense,
  getExpensesByTripId,
  insertExpenseWithSplits,
  updateExpenseWithSplits,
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

    expect(result).toEqual({ kind: "deleted", photoFileNames: [] });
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

  it("removes the expense's revisions and keeps another expense's", async () => {
    seedTrip("t1");
    seedExpense("t1", "m-t1", "e-a", "2026-10-12", 100);
    seedExpense("t1", "m-t1", "e-b", "2026-10-13", 200);
    mockDb
      .insert(schema.expenseRevisions)
      .values(
        [
          ["r1", "e-a"],
          ["r2", "e-a"],
          ["r3", "e-b"],
        ].map(([id, expenseId]) => ({
          id,
          expenseId,
          createdAt: 1,
          snapshot: {},
        })),
      )
      .run();

    const result = await deleteExpense("e-a");

    expect(result).toEqual({ kind: "deleted", photoFileNames: [] });
    expect(
      mockDb
        .select()
        .from(schema.expenseRevisions)
        .all()
        .map((r) => r.id),
    ).toEqual(["r3"]);
  });

  it("removes the expense's photo rows, returns their file names and keeps another expense's photo", async () => {
    seedTrip("t1");
    seedExpense("t1", "m-t1", "e-a", "2026-10-12", 100);
    seedExpense("t1", "m-t1", "e-b", "2026-10-13", 200);
    mockDb
      .insert(schema.expensePhotos)
      .values([
        { id: "p1", expenseId: "e-a", position: 0, fileName: "p1.jpg" },
        { id: "p2", expenseId: "e-a", position: 1, fileName: "p2.heic" },
        { id: "p3", expenseId: "e-b", position: 0, fileName: "p3.jpg" },
      ])
      .run();

    const result = await deleteExpense("e-a");

    expect(result.kind).toBe("deleted");
    if (result.kind !== "deleted") return;
    expect([...result.photoFileNames].sort()).toEqual(["p1.jpg", "p2.heic"]);
    expect(
      mockDb
        .select()
        .from(schema.expensePhotos)
        .all()
        .map((r) => r.id),
    ).toEqual(["p3"]);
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
    expect(mockDb.select().from(schema.expenseRevisions).all()).toEqual([]);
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

  it("writes the paid columns of a euro expense and its split rows", async () => {
    seedTrip("t1");
    mockDb
      .insert(schema.members)
      .values({ id: "m-b", tripId: "t1", name: "Ben", memberColor: "sand" })
      .run();

    await insertExpenseWithSplits(
      {
        ...data,
        amount: 3240,
        splitMethod: "amounts",
        paidCurrencyCode: "EUR",
        paidAmount: 20,
        rate: 162,
      },
      [
        { memberId: "m-t1", individualAmount: 1944, paidIndividualAmount: 12 },
        { memberId: "m-b", individualAmount: 1296, paidIndividualAmount: 8 },
      ],
    );

    const [expense] = await getExpensesByTripId("t1");
    expect(expense).toMatchObject({
      amount: 3240,
      paidCurrencyCode: "EUR",
      paidAmount: 20,
      rate: 162,
    });
    expect(
      expense.splits
        .map((r) => [r.memberId, r.individualAmount, r.paidIndividualAmount])
        .sort(),
    ).toEqual([
      ["m-b", 1296, 8],
      ["m-t1", 1944, 12],
    ]);
  });

  it("writes all four paid columns as null for a trip-currency expense", async () => {
    seedTrip("t1");

    await insertExpenseWithSplits(data, [
      { memberId: "m-t1", individualAmount: 10 },
    ]);

    const [expense] = await getExpensesByTripId("t1");
    expect(expense).toMatchObject({
      paidCurrencyCode: null,
      paidAmount: null,
      rate: null,
    });
    expect(expense.splits[0].paidIndividualAmount).toBeNull();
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

describe("updateExpenseWithSplits", () => {
  const data = {
    paidByMemberId: "m-b",
    amount: 30,
    description: "Dinner",
    activityId: "transport",
    date: "2026-10-20",
    splitMethod: "amounts" as const,
  };

  const allRows = () => ({
    expenses: mockDb.select().from(schema.expenses).all(),
    splits: mockDb.select().from(schema.expenseSplits).all(),
  });

  function seed(): void {
    seedTrip("t1");
    seedTrip("t2");
    mockDb
      .insert(schema.members)
      .values({ id: "m-b", tripId: "t1", name: "Ben", memberColor: "sand" })
      .run();
    seedExpense("t1", "m-t1", "e-a", "2026-10-12", 100);
    seedExpense("t1", "m-t1", "e-b", "2026-10-13", 200);
    seedExpense("t2", "m-t2", "e-c", "2026-10-14", 300);
  }

  it("writes the new fields and splits, keeping id, trip and createdAt", async () => {
    seed();
    const others = () => ({
      expenses: allRows().expenses.filter((r) => r.id !== "e-a"),
      splits: allRows().splits.filter((r) => r.expenseId !== "e-a"),
    });
    const before = others();

    const result = await updateExpenseWithSplits("e-a", data, [
      { memberId: "m-t1", individualAmount: 10 },
      { memberId: "m-b", individualAmount: 20 },
    ]);

    expect(result).toEqual({ kind: "updated" });
    expect(allRows().expenses.find((r) => r.id === "e-a")).toMatchObject({
      ...data,
      id: "e-a",
      tripId: "t1",
      createdAt: 100,
    });
    expect(
      allRows()
        .splits.filter((r) => r.expenseId === "e-a")
        .map((r) => [r.memberId, r.individualAmount])
        .sort(),
    ).toEqual([
      ["m-b", 20],
      ["m-t1", 10],
    ]);
    expect(others()).toEqual(before);
  });

  const revisions = () => mockDb.select().from(schema.expenseRevisions).all();

  it("writes one revision holding the expense as it was before the save", async () => {
    seed();

    await updateExpenseWithSplits("e-a", data, [
      { memberId: "m-t1", individualAmount: 10 },
      { memberId: "m-b", individualAmount: 20 },
    ]);

    expect(revisions()).toEqual([
      {
        id: expect.any(String),
        expenseId: "e-a",
        createdAt: expect.any(Number),
        snapshot: {
          version: 2,
          amount: 10,
          description: null,
          activityId: "food",
          date: "2026-10-12",
          splitMethod: "equally",
          paidByMemberId: "m-t1",
          paidCurrencyCode: null,
          paidAmount: null,
          rate: null,
          splits: [
            {
              memberId: "m-t1",
              individualAmount: 10,
              shares: null,
              paidIndividualAmount: null,
            },
          ],
          people: [{ id: "m-t1", name: "Ana", color: "sand" }],
        },
      },
    ]);
  });

  it("writes no revision when nothing changed", async () => {
    seed();
    const same = {
      paidByMemberId: "m-t1",
      amount: 10,
      description: null,
      activityId: "food",
      date: "2026-10-12",
      splitMethod: "equally" as const,
    };

    const result = await updateExpenseWithSplits("e-a", same, [
      { memberId: "m-t1", individualAmount: 10 },
    ]);

    expect(result).toEqual({ kind: "updated" });
    expect(revisions()).toEqual([]);
  });

  describe("the paid columns", () => {
    const euros = {
      ...data,
      amount: 3240,
      paidCurrencyCode: "EUR",
      paidAmount: 20,
      rate: 162,
    };
    const euroSplits = [
      { memberId: "m-t1", individualAmount: 1944, paidIndividualAmount: 12 },
      { memberId: "m-b", individualAmount: 1296, paidIndividualAmount: 8 },
    ];
    const paidColumns = async () => {
      const [expense] = (await getExpensesByTripId("t1")).filter(
        (e) => e.id === "e-a",
      );
      return {
        expense: [
          expense.amount,
          expense.paidCurrencyCode,
          expense.paidAmount,
          expense.rate,
        ],
        splits: expense.splits
          .map((r) => [r.memberId, r.individualAmount, r.paidIndividualAmount])
          .sort(),
      };
    };

    it("clears all four when the expense goes back to the trip currency", async () => {
      seed();
      await updateExpenseWithSplits("e-a", euros, euroSplits);
      expect((await paidColumns()).expense).toEqual([3240, "EUR", 20, 162]);

      await updateExpenseWithSplits(
        "e-a",
        { ...data, paidCurrencyCode: null, paidAmount: null, rate: null },
        [
          { memberId: "m-t1", individualAmount: 10 },
          { memberId: "m-b", individualAmount: 20 },
        ],
      );

      expect(await paidColumns()).toEqual({
        expense: [30, null, null, null],
        splits: [
          ["m-b", 20, null],
          ["m-t1", 10, null],
        ],
      });
    });

    it("writes one revision for a rate-only edit that leaves the total unchanged", async () => {
      seed();
      await updateExpenseWithSplits("e-a", euros, euroSplits);
      const before = revisions().length;

      // €20 at 162.001 is ¥3,240.02, still ¥3,240 at 0 decimals
      await updateExpenseWithSplits(
        "e-a",
        { ...euros, rate: 162.001 },
        euroSplits,
      );

      const after = revisions();
      expect(after).toHaveLength(before + 1);
      expect(after[after.length - 1].snapshot).toMatchObject({
        amount: 3240,
        paidCurrencyCode: "EUR",
        rate: 162,
      });
    });

    it("stores a changed rate with the converted amounts", async () => {
      seed();
      await updateExpenseWithSplits("e-a", euros, euroSplits);

      // €20 at 165.5 = ¥3,310: Ana €12 → ¥1,986, Ben €8 → ¥1,324
      await updateExpenseWithSplits(
        "e-a",
        { ...euros, amount: 3310, rate: 165.5 },
        [
          {
            memberId: "m-t1",
            individualAmount: 1986,
            paidIndividualAmount: 12,
          },
          { memberId: "m-b", individualAmount: 1324, paidIndividualAmount: 8 },
        ],
      );

      expect(await paidColumns()).toEqual({
        expense: [3310, "EUR", 20, 165.5],
        splits: [
          ["m-b", 1324, 8],
          ["m-t1", 1986, 12],
        ],
      });
    });
  });

  it("returns not-found and writes nothing for an unknown id", async () => {
    seed();
    const before = allRows();

    const result = await updateExpenseWithSplits("missing", data, [
      { memberId: "m-t1", individualAmount: 30 },
    ]);

    expect(result).toEqual({ kind: "not-found" });
    expect(allRows()).toEqual(before);
    expect(revisions()).toEqual([]);
  });

  it("keeps the old expense and splits when a split row fails", async () => {
    seed();
    const before = allRows();

    await expect(
      updateExpenseWithSplits("e-a", data, [
        { memberId: "m-t1", individualAmount: null as never },
      ]),
    ).rejects.toThrow();

    expect(allRows()).toEqual(before);
    expect(revisions()).toEqual([]);
  });
});
