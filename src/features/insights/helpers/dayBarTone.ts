export type DayBarTone = "biggest" | "today" | "plain";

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
