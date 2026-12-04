import { expenses, members } from "@/db/schema";
import { z } from "zod";

// Version 1 of a revision's snapshot: the expense as it was before one save.
// A later shape bumps `version`; the reader keeps accepting every version it knows.
export const expenseSnapshotSchema = z.object({
  version: z.literal(1),
  amount: z.number(),
  description: z.string().nullable(),
  activityId: z.string(),
  date: z.string(),
  splitMethod: z.enum(expenses.splitMethod.enumValues),
  paidByMemberId: z.string(),
  splits: z.array(
    z.object({
      memberId: z.string(),
      individualAmount: z.number(),
      shares: z.number().nullable(),
    }),
  ),
  // Every member the snapshot names, as they were; used only when an id no longer matches a member
  people: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      color: z.enum(members.memberColor.enumValues),
    }),
  ),
});

export type ExpenseSnapshot = z.infer<typeof expenseSnapshotSchema>;

export interface ExpenseRevision {
  id: string;
  expenseId: string;
  createdAt: number; // milliseconds
  snapshot: ExpenseSnapshot;
}
