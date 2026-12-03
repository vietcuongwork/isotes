import { Expense } from "@/types/TExpense";

// The description, or the activity's label when there is none
export function getExpenseTitle(
  expense: Pick<Expense, "description" | "activity">,
): string {
  return expense.description || expense.activity.label;
}
