function parseDateId(dateId: string) {
  // Y/M/D split + local-midnight construction — new Date(dateId) parses as
  // UTC and can shift a day depending on the device's timezone offset.
  const [year, month, day] = dateId.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// "Oct 12"; the year shows only when it isn't now's year
export function formatShortDate(dateId: string, now: Date): string {
  const date = parseDateId(dateId);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

export function formatDateLabel(dateId: string) {
  return parseDateId(dateId).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// "Mon, Oct 12": the expense detail's meta line, no year
export function formatWeekdayDate(dateId: string): string {
  return parseDateId(dateId).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// "Oct 13, 09:14" or "Oct 13, 9:14 AM". The time is built by hand, so Hermes' Intl can't vary it
export function formatSaveTime(ms: number, uses24h: boolean): string {
  const date = new Date(ms);
  const day = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  if (uses24h) return `${day}, ${String(hours).padStart(2, "0")}:${minutes}`;
  return `${day}, ${hours % 12 || 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
}
