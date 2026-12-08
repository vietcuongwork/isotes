import { PaymentRow } from "@/db/schema";

// Money recorded as moved from one member to another, in the trip currency
export interface TPayment {
  id: string;
  tripId: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  // ADR 0001: the enum lives in schema.ts
  method: PaymentRow["method"];
  note: string | null;
  // dateId string, same format as an expense's date
  date: string;
  createdAt: number;
}

export type PaymentMethod = TPayment["method"];
