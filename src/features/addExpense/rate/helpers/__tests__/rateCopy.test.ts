import { getRateNote } from "../rateCopy";

const today = "2026-12-07";
const fetched = {
  kind: "fetched",
  date: today,
  fetchedAt: new Date(2026, 11, 7, 9, 40).getTime(),
} as const;

describe("getRateNote", () => {
  it("names the fetch time for today's fetched rate", () => {
    expect(
      getRateNote({ source: fetched, edited: false, hasRate: true, today }),
    ).toEqual({
      text: "Today's rate, fetched at 09:40. Your bank or card may have charged a little more.",
      tone: "muted",
    });
  });

  it.each([
    ["an edited fetched rate", fetched, true],
    ["a typed rate", { kind: "typed" } as const, false],
  ])("calls %s yours", (_, source, edited) => {
    expect(getRateNote({ source, edited, hasRate: true, today })).toEqual({
      text: "Your rate. It is saved with this expense.",
      tone: "muted",
    });
  });

  it("asks for a rate when the field is empty", () => {
    expect(
      getRateNote({ source: fetched, edited: true, hasRate: false, today }),
    ).toEqual({
      text: "Type the rate from your bank or card app.",
      tone: "muted",
    });
  });
});
