import { ActivityShare, activityShares } from "@/domain/activityShares";
import { Expense } from "@/types/TExpense";

// An ink shade from colors.ink, one per stacked-bar segment in row order
export type ActivityFill = 900 | 700 | 500 | 300 | 100;

export interface ActivityRow extends ActivityShare {
  fill: ActivityFill;
}

export interface ActivityMore {
  count: number;
  amount: number;
  percent: number;
  rows: ActivityRow[];
}

const FILLS: ActivityFill[] = [900, 700, 500, 300];
const LAST_FILL: ActivityFill = 100;
const MAX_ROWS = 5;
const ROWS_BEFORE_MORE = 4;

// Rows from activityShares, each with its bar fill. Past 5 activities, the
// top 4 stay and the rest fold into "n more".
export function buildActivityRows(expenses: Expense[]): {
  rows: ActivityRow[];
  more: ActivityMore | null;
} {
  const all: ActivityRow[] = activityShares(expenses).map((share, index) => ({
    ...share,
    fill: FILLS[index] ?? LAST_FILL,
  }));

  if (all.length <= MAX_ROWS) return { rows: all, more: null };

  const rest = all.slice(ROWS_BEFORE_MORE);
  return {
    rows: all.slice(0, ROWS_BEFORE_MORE),
    more: {
      count: rest.length,
      amount: rest.reduce((sum, row) => sum + row.amount, 0),
      percent: rest.reduce((sum, row) => sum + row.percent, 0),
      rows: rest,
    },
  };
}
