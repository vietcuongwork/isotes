import { InsightsView } from "@/features/insights/helpers/buildInsightsView";

// Local midnight from the Y/M/D parts, as parseDateId in utils/date does
function parseDateId(dateId: string): Date {
  const [year, month, day] = dateId.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDay(date: Date, withYear: boolean): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: withYear ? "numeric" : undefined,
  });
}

// "Oct 12 – 15", "Oct 30 – Nov 2", or both ends with a year when either
// end isn't in now's year: "Dec 30, 2025 – Jan 2, 2026"
function formatRange(firstId: string, lastId: string, now: Date): string {
  const first = parseDateId(firstId);
  const last = parseDateId(lastId);
  const withYear =
    first.getFullYear() !== now.getFullYear() ||
    last.getFullYear() !== now.getFullYear();
  const sameMonth = !withYear && first.getMonth() === last.getMonth();
  const end = sameMonth ? String(last.getDate()) : formatDay(last, withYear);
  return `${formatDay(first, withYear)} – ${end}`;
}

export function formatInsightsSubtitle({
  tripName,
  view,
  now,
}: {
  tripName: string;
  view: InsightsView;
  now: Date;
}): string {
  if (view.kind === "empty") return tripName;

  const { firstDateId, lastDateId, spanDays } = view.series;
  if (view.kind === "oneDay") {
    const date = parseDateId(firstDateId);
    const withYear = date.getFullYear() !== now.getFullYear();
    return `${tripName} · ${formatDay(date, withYear)} · 1 day`;
  }

  const range = formatRange(firstDateId, lastDateId, now);
  return `${tripName} · ${range} · ${spanDays} days`;
}
