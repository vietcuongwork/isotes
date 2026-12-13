/** @jest-environment node */
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import fs from "node:fs";
import path from "node:path";

import * as relations from "../relations";
import * as schema from "../schema";
import { expensePhotos, members, trips } from "../schema";
import { uniqueViolationTarget } from "../sqliteErrors";

const MIGRATIONS_FOLDER = path.resolve(__dirname, "../../../drizzle");
const INDEX_ERROR =
  "UNIQUE constraint failed: index 'members_trip_name_unique'";

// An in-memory database with every migration applied, through drizzle's own migrator
function freshDb() {
  const sqlite = new Database(":memory:");
  const db = drizzle(sqlite);
  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return { sqlite, db };
}

function seedTrips(db: ReturnType<typeof freshDb>["db"], ids: string[]): void {
  for (const id of ids) {
    db.insert(trips)
      .values({ id, name: `Trip ${id}`, currencyCode: "USD" })
      .run();
  }
}

function memberRow(id: string, tripId: string, name: string) {
  return { id, tripId, name, memberColor: "sand" as const };
}

function migrationSql(prefix: string): string[] {
  const file = fs
    .readdirSync(MIGRATIONS_FOLDER)
    .find((f) => f.startsWith(prefix) && f.endsWith(".sql"));
  if (!file) throw new Error(`no migration starting with ${prefix}`);
  return fs
    .readFileSync(path.join(MIGRATIONS_FOLDER, file), "utf8")
    .split("--> statement-breakpoint");
}

describe("members_trip_name_unique", () => {
  it("rejects a same-trip duplicate after trim and ASCII lower-casing", () => {
    const { db } = freshDb();
    seedTrips(db, ["t1"]);
    db.insert(members)
      .values(memberRow("m1", "t1", "Mai"))
      .run();

    expect(() =>
      db
        .insert(members)
        .values(memberRow("m2", "t1", " mai "))
        .run(),
    ).toThrow(INDEX_ERROR);
  });

  it("gives uniqueViolationTarget the index name from a real rejected insert", () => {
    const { db } = freshDb();
    seedTrips(db, ["t1"]);
    db.insert(members)
      .values(memberRow("m1", "t1", "Mai"))
      .run();

    let thrown: unknown;
    try {
      db.insert(members)
        .values(memberRow("m2", "t1", " mai "))
        .run();
    } catch (error) {
      thrown = error;
    }

    expect(uniqueViolationTarget(thrown)).toBe(
      "index 'members_trip_name_unique'",
    );
  });

  it("accepts the same name on another trip", () => {
    const { db } = freshDb();
    seedTrips(db, ["t1", "t2"]);
    db.insert(members)
      .values(memberRow("m1", "t1", "Mai"))
      .run();

    db.insert(members)
      .values(memberRow("m2", "t2", "Mai"))
      .run();

    expect(db.select().from(members).all()).toHaveLength(2);
  });

  it("refuses to build over rows that already clash, and leaves them in place", () => {
    const sqlite = new Database(":memory:");
    for (const prefix of ["0000", "0001"]) {
      for (const statement of migrationSql(prefix)) sqlite.exec(statement);
    }
    sqlite.exec(
      "INSERT INTO trips (id, name, currency_code) VALUES ('t1', 'Trip', 'USD')",
    );
    const insert = sqlite.prepare(
      "INSERT INTO members (id, trip_id, name, member_color) VALUES (?, ?, ?, 'sand')",
    );
    insert.run("m1", "t1", "Mai");
    insert.run("m2", "t1", "mai");

    expect(() => {
      for (const statement of migrationSql("0002")) sqlite.exec(statement);
    }).toThrow(INDEX_ERROR);
    expect(sqlite.prepare("SELECT count(*) AS n FROM members").get()).toEqual({
      n: 2,
    });
  });
});

describe("expense_revisions", () => {
  it("is indexed by expense", () => {
    const { sqlite } = freshDb();

    expect(
      sqlite.prepare("PRAGMA index_list('expense_revisions')").all(),
    ).toContainEqual(
      expect.objectContaining({ name: "expense_revisions_expense_id_idx" }),
    );
  });
});

describe("payments migration", () => {
  it("adds an empty payments table and keeps every existing row", () => {
    const sqlite = new Database(":memory:");
    for (const prefix of ["0000", "0001", "0002", "0003", "0004", "0005"]) {
      for (const statement of migrationSql(prefix)) sqlite.exec(statement);
    }
    sqlite.exec(
      "INSERT INTO trips (id, name, currency_code) VALUES ('t1', 'Trip', 'JPY')",
    );
    sqlite.exec(
      "INSERT INTO members (id, trip_id, name, member_color) VALUES ('m1', 't1', 'Mai', 'sand'), ('m2', 't1', 'Tom', 'olive')",
    );
    sqlite.exec(
      "INSERT INTO expenses (id, trip_id, paid_by_member_id, amount, activity_id, date, split_method) VALUES ('e1', 't1', 'm1', 1000, 'food', '2026-12-01', 'equally')",
    );
    sqlite.exec(
      "INSERT INTO expense_splits (id, expense_id, member_id, individual_amount) VALUES ('s1', 'e1', 'm1', 500), ('s2', 'e1', 'm2', 500)",
    );

    for (const statement of migrationSql("0006")) sqlite.exec(statement);

    const count = (table: string) =>
      sqlite.prepare(`SELECT count(*) AS n FROM ${table}`).get();
    expect(count("trips")).toEqual({ n: 1 });
    expect(count("members")).toEqual({ n: 2 });
    expect(count("expenses")).toEqual({ n: 1 });
    expect(count("expense_splits")).toEqual({ n: 2 });
    expect(count("payments")).toEqual({ n: 0 });
  });
});

describe("expense_photos", () => {
  it("stores a photo row and reads it back, indexed by expense", () => {
    const { sqlite, db } = freshDb();
    sqlite.exec(
      "INSERT INTO trips (id, name, currency_code) VALUES ('t1', 'Trip', 'JPY')",
    );
    sqlite.exec(
      "INSERT INTO members (id, trip_id, name, member_color) VALUES ('m1', 't1', 'Mai', 'sand')",
    );
    sqlite.exec(
      "INSERT INTO expenses (id, trip_id, paid_by_member_id, amount, activity_id, date, split_method) VALUES ('e1', 't1', 'm1', 1000, 'food', '2026-12-01', 'equally')",
    );

    db.insert(expensePhotos)
      .values({ id: "p1", expenseId: "e1", position: 0, fileName: "p1.jpg" })
      .run();

    expect(db.select().from(expensePhotos).all()).toEqual([
      expect.objectContaining({
        id: "p1",
        expenseId: "e1",
        position: 0,
        fileName: "p1.jpg",
      }),
    ]);
    expect(
      sqlite.prepare("PRAGMA index_list('expense_photos')").all(),
    ).toContainEqual(
      expect.objectContaining({ name: "expense_photos_expense_id_idx" }),
    );
  });
});

describe("trip_visits migration", () => {
  it("adds an empty trip_visits table and keeps every existing trip", () => {
    const sqlite = new Database(":memory:");
    for (let i = 0; i <= 8; i++) {
      for (const statement of migrationSql(`000${i}`)) sqlite.exec(statement);
    }
    sqlite.exec(
      "INSERT INTO trips (id, name, currency_code) VALUES ('t1', 'Trip', 'JPY')",
    );

    for (const statement of migrationSql("0009")) sqlite.exec(statement);

    const count = (table: string) =>
      sqlite.prepare(`SELECT count(*) AS n FROM ${table}`).get();
    expect(count("trips")).toEqual({ n: 1 });
    expect(count("trip_visits")).toEqual({ n: 0 });
  });

  it("reads a trip with no visit row as visit: null", async () => {
    const sqlite = new Database(":memory:");
    const db = drizzle(sqlite, { schema: { ...schema, ...relations } });
    migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    sqlite.exec(
      "INSERT INTO trips (id, name, currency_code) VALUES ('t1', 'Trip', 'JPY'), ('t2', 'Trip', 'JPY')",
    );
    db.insert(schema.tripVisits)
      .values({ tripId: "t2", lastOpenedAt: 1_700_000_000 })
      .run();

    const rows = await db.query.trips.findMany({
      orderBy: schema.trips.id,
      with: { visit: true },
    });

    expect(rows.map((row) => row.visit)).toEqual([
      null,
      { tripId: "t2", lastOpenedAt: 1_700_000_000 },
    ]);
  });
});
