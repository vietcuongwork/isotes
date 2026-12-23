import { desc, eq } from "drizzle-orm";
import { randomUUID } from "expo-crypto";
import { db } from "./client";
import { members, NewTrip, trips } from "./schema";

export async function insertTrip(data: Omit<NewTrip, "id">) {
  const id = randomUUID();

  await db.transaction(async (tx) => {
    await tx.insert(trips).values({ ...data, id });
    await tx.insert(members).values({
      id: randomUUID(),
      tripId: id,
      name: "You",
      isOwner: true,
      memberColor: "honey",
    });
  });

  return id;
}

export function getTripsWithRelations() {
  return db.query.trips.findMany({
    orderBy: desc(trips.createdAt),
    with: {
      members: true,
      expenses: { with: { splits: true } },
      payments: true,
      visit: true,
    },
  });
}

export async function getTripCurrencyCodes(): Promise<string[]> {
  const rows = await db
    .select({ currencyCode: trips.currencyCode })
    .from(trips)
    .orderBy(desc(trips.createdAt));
  return rows.map((row) => row.currencyCode);
}

export function getTripById(tripId: string) {
  return db.query.trips.findFirst({
    where: eq(trips.id, tripId),
  });
}
