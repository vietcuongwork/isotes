export type DayBarTone = "biggest" | "today" | "plain";

// The biggest day's colour wins when today is also the biggest day
export function dayBarTone({
  dateId,
  highlightDateId,
  today,
}: {
  dateId: string;
  highlightDateId: string;
  today: string;
}): DayBarTone {
  if (dateId === highlightDateId) return "biggest";
  return dateId === today ? "today" : "plain";
}
