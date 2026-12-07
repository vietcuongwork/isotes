import { expenses, members } from "@/db/schema";
import { z } from "zod";

const splitV1Schema = z.object({
  memberId: z.string(),
  individualAmount: z.number(),
  shares: z.number().nullable(),
});

const snapshotFields = {
  amount: z.number(),
  description: z.string().nullable(),
  activityId: z.string(),
  date: z.string(),
  splitMethod: z.enum(expenses.splitMethod.enumValues),
  paidByMemberId: z.string(),
  // Every member the snapshot names, as they were; used only when an id no longer matches a member
  people: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      color: z.enum(members.memberColor.enumValues),
    }),
  ),
};

// Version 1: the expense as it was before one save, in the trip currency only
const snapshotV1Schema = z.object({
  version: z.literal(1),
  ...snapshotFields,
  splits: z.array(splitV1Schema),
});

// Version 2 adds the currency lens (ADR 0020): null when paid in the trip currency
const snapshotV2Schema = z.object({
  version: z.literal(2),
  ...snapshotFields,
  paidCurrencyCode: z.string().nullable(),
  paidAmount: z.number().nullable(),
  rate: z.number().nullable(),
  splits: z.array(
    splitV1Schema.extend({ paidIndividualAmount: z.number().nullable() }),
  ),
});

export type ExpenseSnapshot = z.infer<typeof snapshotV2Schema>;

// The reader accepts every version it knows and hands out the newest shape;
// a version 1 snapshot reads as paid in the trip currency
export const expenseSnapshotSchema = z
  .discriminatedUnion("version", [snapshotV1Schema, snapshotV2Schema])
  .transform((snapshot): ExpenseSnapshot =>
    snapshot.version === 2
      ? snapshot
      : {
          ...snapshot,
          version: 2,
          paidCurrencyCode: null,
          paidAmount: null,
          rate: null,
          splits: snapshot.splits.map((split) => ({
            ...split,
            paidIndividualAmount: null,
          })),
        },
  );

export interface ExpenseRevision {
  id: string;
  expenseId: string;
  createdAt: number; // milliseconds
  snapshot: ExpenseSnapshot;
}
