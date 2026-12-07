import { RateSource } from "@/types/TExpense";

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

// The Exchange rate sheet's note under the field (spec, "Screen copy")
export function getRateNote(params: {
  source: RateSource;
  // the field differs from the draft's rate
  edited: boolean;
  hasRate: boolean;
  today: string;
}): RateNote {
  const { source, edited, hasRate, today } = params;
  if (!hasRate) {
    return { text: "Type the rate from your bank or card app.", tone: "muted" };
  }
  if (!edited && source.kind === "fetched" && source.date === today) {
    return {
      text: `Today's rate, fetched at ${formatClockTime(source.fetchedAt)}. ${BANK_CAVEAT}`,
      tone: "muted",
    };
  }
  return { text: "Your rate. It is saved with this expense.", tone: "muted" };
}
