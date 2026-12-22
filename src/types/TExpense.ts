import { ExpenseRow, NewExpenseSplit } from "@/db/schema";
import { Currency } from "@/types/TCreateTrip";
import { colors } from "@/themes/color";
import { LucideIcon } from "lucide-react-native";

export interface Activity {
  id: string;
  label: string;
  Icon: LucideIcon;
}

export type SplitMethod = ExpenseRow["splitMethod"];

export type PersistedSplitRow = Omit<NewExpenseSplit, "id" | "expenseId">;

export type MemberColor = keyof typeof colors.member;

export interface Member {
  id: string;
  tripId: string;
  name: string;
  isOwner: boolean;
  memberColor: MemberColor;
  paymentQr: string | null;
  createdAt: number;
}

export interface Split {
  id: string;
  expenseId: string;
  memberId: string;
  individualAmount: number;
  shares: number | null;
  paidIndividualAmount: number | null;
}

export interface ExpensePaid {
  currency: Currency;
  amount: number;
  rate: number;
}

export interface Expense {
  id: string;
  tripId: string;
  paidByMemberId: string;
  amount: number;
  description: string;
  activity: Activity;
  date: string;
  splitMethod: SplitMethod;
  createdAt: number;
  splits: Split[];
  paid: ExpensePaid | null;
}

export interface ExpenseSheetErrors {
  amount: boolean;
  paidByMemberId: boolean;
  split: boolean;
  rate: boolean;
}

export interface SplitSelection {
  selectedMemberIds: string[];
  splitAmounts: Record<string, string>;
  splitShares: Record<string, number>;
}

export type RateSource =
  | { kind: "none" }
  | { kind: "loading" }
  | { kind: "fetched"; date: string; fetchedAt: number }
  | { kind: "cached"; date: string }
  | { kind: "trip" }
  | { kind: "typed" }
  | { kind: "saved" };

export interface ExpenseDraft extends SplitSelection {
  amount: string;
  description: string;
  date: string;
  activity: Activity;
  splitMethod: SplitMethod;
  paidByMemberId: string;
  paidCurrency: Currency | null;
  rateInput: string;
  rateSource: RateSource;
}
