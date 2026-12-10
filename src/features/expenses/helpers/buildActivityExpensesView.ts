import { ACTIVITIES } from "@/domain/activities";
import { activityShares } from "@/domain/activityShares";
import {
  ExpenseDay,
  groupExpensesByDay,
} from "@/features/expenses/helpers/expensesHelpers";
import { Currency } from "@/types/TCreateTrip";
import { Expense } from "@/types/TExpense";
import { formatDisplayAmount } from "@/utils/currency";

// activityLabel null: the route's id isn't an activity, so the title is "Expenses"
export type ActivityExpensesView =
  | {
      kind: "list";
      activityLabel: string;
      total: number;
      count: number;
      percent: number;
      caption: string;
      days: ExpenseDay[];
    }
  | {
      kind: "empty";
      activityLabel: string | null;
      heading: string;
      caption: string | null;
    };

function formatCaption(args: {
  amount: number;
  count: number;
  percent: number;
  currency: Currency;
}): string {
  const { amount, count, percent, currency } = args;
  const total = formatDisplayAmount(
    amount,
    currency.symbol,
    currency.decimalDigits,
  );
  return `${total} · ${count} ${count === 1 ? "expense" : "expenses"} · ${percent}% of spending`;
}

// `expenses` is the whole trip in the query's date desc, createdAt desc
// order: the percent needs the trip total, and filtering keeps the order
// groupExpensesByDay relies on
export function buildActivityExpensesView(args: {
  expenses: Expense[];
  activityId: string;
  currency: Currency;
}): ActivityExpensesView {
  const { expenses, activityId, currency } = args;
  const activity = ACTIVITIES.find((candidate) => candidate.id === activityId);
  if (!activity) {
    return {
      kind: "empty",
      activityLabel: null,
      heading: "No expenses",
      caption: null,
    };
  }

  const share = activityShares(expenses).find(
    (candidate) => candidate.activity.id === activityId,
  );
  if (!share) {
    return {
      kind: "empty",
      activityLabel: activity.label,
      heading: `No ${activity.label} expenses`,
      caption: `Expenses you tag ${activity.label} show up here`,
    };
  }

  const matching = expenses.filter(
    (expense) => expense.activity.id === activityId,
  );
  return {
    kind: "list",
    activityLabel: activity.label,
    total: share.amount,
    count: matching.length,
    percent: share.percent,
    caption: formatCaption({
      amount: share.amount,
      count: matching.length,
      percent: share.percent,
      currency,
    }),
    days: groupExpensesByDay(matching),
  };
}
