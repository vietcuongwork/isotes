/** @jest-environment node */
import Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "node:path";

import { deleteMember, restoreMember, setMemberPaymentQr } from "../members";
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

function paymentQrOf(id: string) {
  return mockDb
    .select({ paymentQr: schema.members.paymentQr })
    .from(schema.members)
    .where(eq(schema.members.id, id))
    .get()?.paymentQr;
}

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

describe("setMemberPaymentQr", () => {
  it("writes the text on that member only", async () => {
    const result = await setMemberPaymentQr({ id: "m-tom", text: "tom-qr" });

    expect(result).toEqual({ kind: "updated" });
    expect(paymentQrOf("m-tom")).toBe("tom-qr");
    expect(paymentQrOf("m-you")).toBeNull();
  });

  it("clears it with null", async () => {
    await setMemberPaymentQr({ id: "m-tom", text: "tom-qr" });

    await setMemberPaymentQr({ id: "m-tom", text: null });

    expect(paymentQrOf("m-tom")).toBeNull();
  });

  it("returns not-found for a missing id", async () => {
    const result = await setMemberPaymentQr({ id: "m-gone", text: "x" });

    expect(result).toEqual({ kind: "not-found" });
  });
});

describe("restoreMember", () => {
  it("brings the payment QR back with the member", async () => {
    await setMemberPaymentQr({ id: "m-tom", text: "tom-qr" });
    const result = await deleteMember("m-tom");
    if (result.kind !== "removed") throw new Error("not removed");

    await restoreMember(result.member);

    expect(paymentQrOf("m-tom")).toBe("tom-qr");
  });
});
