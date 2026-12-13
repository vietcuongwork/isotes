import { ACTIVITIES } from "@/domain/activities";
import { buildInsightsView } from "@/features/insights/helpers/buildInsightsView";
import { buildShareCard } from "@/features/insights/shareCard/helpers/buildShareCard";
import { colors } from "@/themes/color";
import { type Currency } from "@/types/TCreateTrip";
import { type Expense, type Member } from "@/types/TExpense";

const YEN: Currency = {
  name: "Yen",
  code: "JPY",
  symbol: "¥",
  decimalDigits: 0,
};
const TODAY = "2026-10-15";

function makeMember(id: string, name: string, createdAt: number): Member {
  return {
    id,
    tripId: "t",
    name,
    isOwner: false,
    memberColor: "periwinkle",
    paymentQr: null,
    createdAt,
  };
}

function makeExpense(
  id: string,
  date: string,
  amount: number,
  activityIndex = 0,
  shares: Record<string, number> = {},
): Expense {
  return {
    id,
    tripId: "t",
    paidByMemberId: "you",
    amount,
    description: id,
    activity: ACTIVITIES[activityIndex],
    date,
    splitMethod: "amounts",
    createdAt: 0,
    splits: Object.entries(shares).map(([memberId, individualAmount]) => ({
      id: `${id}-${memberId}`,
      expenseId: id,
      memberId,
      individualAmount,
      shares: null,
      paidIndividualAmount: null,
    })),
    paid: null,
  };
}

function build(
  expenses: Expense[],
  opts: {
    members?: Member[];
    tripName?: string;
    subtitle?: string;
  } = {},
) {
  const view = buildInsightsView({
    expenses,
    members: opts.members ?? [],
  });
  if (view.kind === "empty") throw new Error("empty view");
  const tripName = opts.tripName ?? "Kyoto";
  return buildShareCard({
    view,
    tripName,
    subtitle: opts.subtitle ?? `${tripName} · Oct 12 – today · 4 days so far`,
    currency: YEN,
    expenseCount: expenses.length,
  });
}

const FOUR_DAYS = [
  makeExpense("a", "2026-10-12", 1000),
  makeExpense("b", "2026-10-13", 2000),
  makeExpense("c", "2026-10-14", 500),
  makeExpense("d", "2026-10-15", 4000),
];

describe("buildShareCard header, stats and bars", () => {
  it("builds a four-day card", () => {
    const card = build(FOUR_DAYS);

    expect(card.layout).toBe("days");
    expect(card.title).toBe("Kyoto");
    expect(card.pose).toBe("happy");
    expect(card.stats).toEqual({ spent: "¥7,500", perDay: "¥1,875" });
    expect(card.gap).toBe(8);
    expect(card.bars.map((bar) => bar.marked)).toEqual([
      false,
      false,
      false,
      true,
    ]);
    expect(card.bars.map((bar) => bar.ratio)).toEqual([0.25, 0.5, 0.125, 1]);
    expect(card.avgRatio).toBeCloseTo(1875 / 4000);
  });

  it("always draws the happy raven", () => {
    const card = build(FOUR_DAYS.slice(0, 3));

    expect(card.pose).toBe("happy");
  });

  it("gives one bar per spending day and marks only the biggest", () => {
    const card = build([
      makeExpense("a", "2026-10-01", 500),
      makeExpense("b", "2026-10-05", 2000),
      makeExpense("c", "2026-10-09", 1000),
    ]);

    expect(card.bars.map((bar) => bar.ratio)).toEqual([0.25, 1, 0.5]);
    expect(card.bars.map((bar) => bar.marked)).toEqual([false, true, false]);
  });

  it("narrows the gap to 2 past 14 days", () => {
    const expenses = Array.from({ length: 15 }, (_, i) =>
      makeExpense(
        `e${i}`,
        `2026-10-${String(i + 1).padStart(2, "0")}`,
        100 + i,
      ),
    );

    expect(build(expenses).gap).toBe(2);
  });

  it("labels the ends as dates, never Today", () => {
    const card = build(FOUR_DAYS);

    expect(card.firstLabel).toBe("Oct 12");
    expect(card.lastLabel).toBe("Oct 15");
  });

  it("drops the trip name from the caption", () => {
    expect(build(FOUR_DAYS).caption).toBe("Oct 12 – today · 4 days so far");
  });

  it("drops only the leading name when the name holds a separator", () => {
    const card = build(FOUR_DAYS, {
      tripName: "A · B",
      subtitle: "A · B · Oct 12 – today · 4 days so far",
    });

    expect(card.caption).toBe("Oct 12 – today · 4 days so far");
  });
});

describe("buildShareCard lists", () => {
  it("folds 6 activities into 4 rows and 2 more, percents adding to 100", () => {
    const expenses = [
      makeExpense("a", "2026-10-14", 600, 0),
      makeExpense("b", "2026-10-14", 500, 1),
      makeExpense("c", "2026-10-15", 400, 2),
      makeExpense("d", "2026-10-15", 300, 3),
      makeExpense("e", "2026-10-15", 200, 4),
      makeExpense("f", "2026-10-15", 100, 5),
    ];
    const { rows, more } = build(expenses).activities;

    expect(rows).toHaveLength(4);
    expect(more?.count).toBe(2);
    const sum = rows.reduce((s, r) => s + r.percent, 0) + (more?.percent ?? 0);
    expect(sum).toBe(100);
  });

  it("folds exactly 5 activities into 4 rows and 1 more", () => {
    const expenses = [0, 1, 2, 3, 4].map((i) =>
      makeExpense(
        `e${i}`,
        i % 2 ? "2026-10-14" : "2026-10-15",
        500 - i * 50,
        i,
      ),
    );
    const { rows, more } = build(expenses).activities;

    expect(rows).toHaveLength(4);
    expect(more?.count).toBe(1);
  });

  it("shows 3 activities with no more", () => {
    const expenses = [0, 1, 2].map((i) =>
      makeExpense(`e${i}`, i ? "2026-10-14" : "2026-10-15", 500 - i * 50, i),
    );
    const { rows, more } = build(expenses).activities;

    expect(rows).toHaveLength(3);
    expect(more).toBeNull();
    expect(rows[0]).toMatchObject({ name: ACTIVITIES[0].label, fill: 900 });
  });

  const MEMBERS = ["a", "b", "c", "d", "e"].map((id, i) =>
    makeMember(id, id.toUpperCase(), i),
  );

  it("folds 5 people into 4 rows and 1 more with the summed amount", () => {
    const expenses = [
      makeExpense("x", "2026-10-14", 1500, 0, {
        a: 500,
        b: 400,
        c: 300,
        d: 200,
        e: 100,
      }),
      makeExpense("y", "2026-10-15", 10, 0),
    ];
    const { rows, more } = build(expenses, { members: MEMBERS }).people;

    expect(rows.map((r) => r.name)).toEqual(["A", "B", "C", "D"]);
    expect(rows[0]).toEqual({
      name: "A",
      amountText: "¥500",
      color: colors.member.periwinkle,
    });
    expect(more).toEqual({ count: 1, amountText: "¥100" });
  });

  it("shows one member as one row", () => {
    const expenses = [
      makeExpense("x", "2026-10-14", 500, 0, { a: 500 }),
      makeExpense("y", "2026-10-15", 10, 0),
    ];
    const { rows, more } = build(expenses, { members: [MEMBERS[0]] }).people;

    expect(rows).toHaveLength(1);
    expect(more).toBeNull();
  });

  it("keeps a member at 0 last", () => {
    const expenses = [
      makeExpense("x", "2026-10-14", 500, 0, { a: 500 }),
      makeExpense("y", "2026-10-15", 10, 0),
    ];
    const { rows } = build(expenses, {
      members: [MEMBERS[1], MEMBERS[0]],
    }).people;

    expect(rows.map((r) => r.name)).toEqual(["A", "B"]);
    expect(rows[1].amountText).toBe("¥0");
  });
});

describe("buildShareCard one-day layout", () => {
  const oneDay = (count: number, opts: Parameters<typeof build>[1] = {}) =>
    build(
      Array.from({ length: count }, (_, i) =>
        makeExpense(`e${i}`, TODAY, 1000),
      ),
      { subtitle: `Kyoto · Oct 15 · today`, ...opts },
    );

  it("builds the hero with no bars for several expenses", () => {
    const card = oneDay(6);
    expect(card.layout).toBe("oneDay");
    expect(card.bars).toEqual([]);
    expect(card.stats).toBeNull();
    expect(card.hero).toEqual({
      label: "Total spent",
      amountText: "¥6,000",
      countText: "6 expenses",
    });
    expect(card.caption).toBe("Oct 15 · today");
  });

  it("says 1 expense for a single expense", () => {
    expect(oneDay(1).hero?.countText).toBe("1 expense");
  });

  it("is a one-day card when yesterday was the spending day", () => {
    const card = build([makeExpense("e", "2026-10-14", 500)], {
      subtitle: "Kyoto · Oct 14 – today",
    });
    expect(card.layout).toBe("oneDay");
    expect(card.bars).toEqual([]);
    expect(card.hero?.countText).toBe("1 expense");
  });

  it("keeps the pose and the lists", () => {
    const card = oneDay(2);
    expect(card.pose).toBe("happy");
    expect(card.activities.rows.length).toBeGreaterThan(0);
  });
});
