// Local midnight from the Y/M/D parts, as parseDateId in utils/date does
function parseDateId(dateId: string): Date {
  const [year, month, day] = dateId.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// VoiceOver's text for a bar: "Monday Oct 12, ¥52,300"; it adds ", button"
export function formatDayBarLabel(dateId: string, amountText: string): string {
  const date = parseDateId(dateId);
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  const monthDay = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  return `${weekday} ${monthDay}, ${amountText}`;
}

// The day preview's title: "Tue, Oct 13"
export function formatDayPreviewTitle(dateId: string): string {
  return parseDateId(dateId).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// The label under a column: "Mon 12"
export function formatDayColumnLabel(dateId: string): string {
  const date = parseDateId(dateId);
  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
  return `${weekday} ${date.getDate()}`;
}
