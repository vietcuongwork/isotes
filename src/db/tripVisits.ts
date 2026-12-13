import { sql } from "drizzle-orm";
import { db } from "./client";
import { tripVisits } from "./schema";

// One row per trip: each open moves its time forward
export async function upsertTripVisit(tripId: string): Promise<void> {
  const lastOpenedAt = sql`(unixepoch())`;
  await db
    .insert(tripVisits)
    .values({ tripId, lastOpenedAt })
    .onConflictDoUpdate({ target: tripVisits.tripId, set: { lastOpenedAt } });
}
