import { formatRateValue } from "@/domain/currencyLens";
import { Currency } from "@/types/TCreateTrip";
import { RateSource } from "@/types/TExpense";
import { formatShortDate } from "@/utils/date";

export interface RateNote {
  text: string;
  // strong: an offline rate, drawn in ink 700
  tone: "muted" | "strong";
}

const BANK_CAVEAT = "Your bank or card may have charged a little more.";

// 24-hour, whatever the device's clock setting (spec, Screen copy)
function formatClockTime(ms: number): string {
  const time = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(time.getHours())}:${pad(time.getMinutes())}`;
}

// "Oct 10", with the year only when it isn't today's year
function formatNoteDate(dateId: string, today: string): string {
  const todayYear = new Date(Number(today.slice(0, 4)), 0, 1);
  return formatShortDate(dateId, todayYear);
}

// The Exchange rate sheet's note under the field (spec, "Screen copy")
export function getRateNote(params: {
  source: RateSource;
  // the field differs from the draft's rate
  edited: boolean;
  hasRate: boolean;
  today: string;
  // the expense's date
  date: string;
}): RateNote {
  const { source, edited, hasRate, today, date } = params;
  if (!hasRate) {
    return { text: "Type the rate from your bank or card app.", tone: "muted" };
  }
  if (!edited && source.kind === "fetched" && source.date === today) {
    return {
      text: `Today's rate, fetched at ${formatClockTime(source.fetchedAt)}. ${BANK_CAVEAT}`,
      tone: "muted",
    };
  }
  if (!edited && source.kind === "fetched") {
    return {
      text: `Rate for ${formatNoteDate(source.date, today)}. ${BANK_CAVEAT}`,
      tone: "muted",
    };
  }
  if (!edited && source.kind === "saved") {
    return { text: "The rate saved with this expense.", tone: "muted" };
  }
  if (!edited && source.kind === "cached") {
    const ask =
      date === today
        ? "today's"
        : `the rate for ${formatNoteDate(date, today)}`;
    return {
      text: `You're offline, so this is the last rate we saved, from ${formatNoteDate(source.date, today)}. Edit it if you know ${ask}.`,
      tone: "strong",
    };
  }
  if (!edited && source.kind === "trip") {
    return { text: "Your last rate on this trip.", tone: "strong" };
  }
  return { text: "Your rate. It is saved with this expense.", tone: "muted" };
}

// The line under the amount, read by VoiceOver (spec, "Screen copy")
export function getRateLineLabel(params: {
  // the converted trip amount, null with no usable rate
  savedAs: string | null;
  rate: number | null;
  paid: Currency;
  trip: Currency;
  offline: boolean;
}): string {
  const { savedAs, rate, paid, trip, offline } = params;
  if (savedAs === null || rate === null) return "Add a rate";
  const tag = offline ? ", offline rate" : "";
  return `Saved as ${savedAs}, rate ${paid.symbol}1 equals ${formatRateValue(rate, trip)}${tag}, edit rate`;
}

// The Exchange rate sheet's Back button (spec, "Screen copy"). `date` is the
// known rate's date, `rate` the rate it restores
export function getBackLabel(params: {
  mode: "add" | "edit";
  today: string;
  date: string;
  rate: number;
  trip: Currency;
}): string {
  const { mode, today, date, rate, trip } = params;
  const value = formatRateValue(rate, trip);
  const day = formatNoteDate(date, today);
  if (mode === "edit") return `Use the rate for ${day} (${value})`;
  if (date === today) return `Back to today's rate (${value})`;
  return `Back to the rate for ${day} (${value})`;
}
