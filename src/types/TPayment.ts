import { PaymentRow } from "@/db/schema";
import { Member } from "@/types/TExpense";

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

export type TransferRow = {
  key: string; // `${from.id}-${to.id}`
  from: Member;
  to: Member;
  sentence: string; // "Mai pays Linh", "Tom pays you", "You pay Linh"
  amount: string; // "¥4,100"
  amountValue: number; // 4100, rounded to the currency; the sheet's prefill
};

export type PaymentSheetMode =
  | { kind: "route"; transfer: TransferRow }
  | {
      kind: "free"; // "Record a payment" on an owing row: the payee is picked in the sheet
      payer: Member;
      payees: Member[]; // everyone but the payer, owner first
      owedTotal: number; // what the payer owes in total, >= 0
    }
  | {
      kind: "edit";
      payment: TPayment;
      payer: Member;
      payee: Member;
      owedWithout: number; // payer's total owed without this payment, >= 0
      afterText: string; // "left ¥8,600" | "square" | "gets back ¥400"
    };
