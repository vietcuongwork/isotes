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

// A split row as persisted by insertExpenseWithSplits (id and expenseId are
// assigned there).
export type PersistedSplitRow = Omit<NewExpenseSplit, "id" | "expenseId">;

// Source of truth for which colours a member can be assigned. If you add or
// remove a key here (or in color.js's `member`/`memberInk`), also update the
// `memberColor` enum array in src/db/schema.ts by hand — drizzle needs a
// literal tuple there, so it can't be derived from this type at runtime.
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
  // the typed amount in the paid currency, for a split by amounts under a lens
  paidIndividualAmount: number | null;
}

// What was paid, when it wasn't the trip currency (the currency lens)
export interface ExpensePaid {
  currency: Currency;
  amount: number;
  // trip-currency units per one paid unit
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
  // null when paid in the trip currency
  paid: ExpensePaid | null;
}

export interface ExpenseSheetErrors {
  amount: boolean;
  paidByMemberId: boolean;
  split: boolean;
  // a paid currency with no usable rate
  rate: boolean;
}

export interface SplitSelection {
  selectedMemberIds: string[];
  splitAmounts: Record<string, string>;
  splitShares: Record<string, number>;
}

// Where the draft's rate came from; draft-only, never saved (spec decision 11)
export type RateSource =
  | { kind: "none" }
  | { kind: "loading" }
  | { kind: "fetched"; date: string; fetchedAt: number }
  | { kind: "cached"; date: string }
  | { kind: "trip" }
  | { kind: "typed" }
  | { kind: "saved" };

// The add-expense sheet's full draft shape (useExpenseSheetStore's editable
// fields). Single source of truth so getIsDraftRestored/validateExpenseSheet
// don't each hand-declare their own overlapping params object — pick the
// subset a given function needs off this instead of redeclaring fields.
export interface ExpenseDraft extends SplitSelection {
  amount: string;
  description: string;
  date: string;
  activity: Activity;
  splitMethod: SplitMethod;
  paidByMemberId: string;
  // the currency lens: null while typing in the trip currency
  paidCurrency: Currency | null;
  rateInput: string;
  rateSource: RateSource;
}
