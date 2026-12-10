import { type ActivityFill } from "@/features/insights/helpers/buildActivityRows";
import { type InsightsView } from "@/features/insights/helpers/buildInsightsView";
import { colors } from "@/themes/color";
import { type Currency } from "@/types/TCreateTrip";
import { formatDisplayAmount } from "@/utils/currency";

export type SharePose = "happy" | "sleeping";

export interface ShareBar {
  ratio: number; // the day's total ÷ the biggest day's total
  marked: boolean;
}

export interface ShareActivityRow {
  name: string;
  percent: number;
  fill: ActivityFill;
}

export interface SharePersonRow {
  name: string;
  amountText: string;
  color: string;
}

export interface ShareCardModel {
  layout: "days" | "oneDay";
  title: string;
  caption: string;
  pose: SharePose;
  stats: { spent: string; perDay: string } | null;
  hero: { label: string; amountText: string; countText: string } | null;
  bars: ShareBar[];
  avgRatio: number;
  gap: number;
  firstLabel: string;
  lastLabel: string;
  activities: {
    rows: ShareActivityRow[];
    more: { count: number; percent: number } | null;
  };
  people: {
    rows: SharePersonRow[];
    more: { count: number; amountText: string } | null;
  };
}

type SpendingView = Extract<InsightsView, { kind: "oneDay" | "days" }>;

const WIDE_GAP_AFTER_DAYS = 14;
const LIST_ROWS = 4;

// The view folds only past 5 activities, so join its rows and fold again at 4
function buildActivities(view: SpendingView): ShareCardModel["activities"] {
  const all = [...view.activities.rows, ...(view.activities.more?.rows ?? [])];
  const rest = all.slice(LIST_ROWS);
  return {
    rows: all.slice(0, LIST_ROWS).map((row) => ({
      name: row.activity.label,
      percent: row.percent,
      fill: row.fill,
    })),
    more:
      rest.length > 0
        ? {
            count: rest.length,
            percent: rest.reduce((sum, row) => sum + row.percent, 0),
          }
        : null,
  };
}

function buildPeople(
  view: SpendingView,
  format: (amount: number) => string,
): ShareCardModel["people"] {
  const rest = view.people.slice(LIST_ROWS);
  return {
    rows: view.people.slice(0, LIST_ROWS).map((person) => ({
      name: person.member.name,
      amountText: format(person.amount),
      color: colors.member[person.member.memberColor],
    })),
    more:
      rest.length > 0
        ? {
            count: rest.length,
            amountText: format(rest.reduce((sum, p) => sum + p.amount, 0)),
          }
        : null,
  };
}

// "2026-10-12" as "Oct 12", from a local-midnight date
function formatDateLabel(dateId: string): string {
  const [year, month, day] = dateId.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function buildShareCard(args: {
  view: SpendingView;
  tripName: string;
  subtitle: string;
  currency: Currency;
  expenseCount: number;
}): ShareCardModel {
  const { view, tripName, subtitle, currency, expenseCount } = args;
  const { series } = view;
  const format = (amount: number) =>
    formatDisplayAmount(amount, currency.symbol, currency.decimalDigits);
  const prefix = `${tripName} · `;
  const pose: SharePose = series.kind === "ongoing" ? "happy" : "sleeping";
  const shared = {
    title: tripName,
    caption: subtitle.startsWith(prefix)
      ? subtitle.slice(prefix.length)
      : subtitle,
    pose,
    activities: buildActivities(view),
    people: buildPeople(view, format),
  };

  // The hero card has no chart, so the bar fields stay empty
  if (view.kind === "oneDay") {
    return {
      ...shared,
      layout: "oneDay",
      stats: null,
      hero: {
        label: "Spent so far",
        amountText: format(series.total),
        countText:
          expenseCount === 1 ? "1 expense" : `${expenseCount} expenses`,
      },
      bars: [],
      avgRatio: 0,
      gap: 0,
      firstLabel: "",
      lastLabel: "",
    };
  }

  const max = Math.max(...series.days.map((day) => day.total));
  return {
    ...shared,
    layout: "days",
    stats: { spent: format(series.total), perDay: format(series.average) },
    hero: null,
    bars: series.days.map((day) => ({
      ratio: max > 0 ? day.total / max : 0,
      marked: day.dateId === series.highlightDateId,
    })),
    avgRatio: max > 0 ? series.average / max : 0,
    gap: series.days.length > WIDE_GAP_AFTER_DAYS ? 2 : 8,
    firstLabel: formatDateLabel(series.days[0].dateId),
    lastLabel: formatDateLabel(series.days[series.days.length - 1].dateId),
  };
}
