import { PaymentRow } from "@/db/schema";
import { Member } from "@/types/TExpense";

export interface TPayment {
  id: string;
  tripId: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  method: PaymentRow["method"];
  note: string | null;
  date: string;
  createdAt: number;
}

export type PaymentMethod = TPayment["method"];

export type TransferRow = {
  key: string;
  from: Member;
  to: Member;
  sentence: string;
  amount: string;
  amountValue: number;
};

export type PaymentSheetMode =
  | { kind: "route"; transfer: TransferRow }
  | {
      kind: "free";
      payer: Member;
      payees: Member[];
      owedTotal: number;
    }
  | {
      kind: "edit";
      payment: TPayment;
      payer: Member;
      payee: Member;
      owedWithout: number;
      afterText: string;
    };
