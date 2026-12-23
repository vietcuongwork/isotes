function parseDateId(dateId: string): Date {
  const [year, month, day] = dateId.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatDayBarLabel(dateId: string, amountText: string): string {
  const date = parseDateId(dateId);
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  const monthDay = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  return `${weekday} ${monthDay}, ${amountText}`;
}

export function formatDayPreviewTitle(dateId: string): string {
  return parseDateId(dateId).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatDayColumnLabel(dateId: string): string {
  const date = parseDateId(dateId);
  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
  return `${weekday} ${date.getDate()}`;
}
