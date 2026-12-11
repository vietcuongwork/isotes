import { ACTIVITIES } from "@/domain/activities";
import {
  ChangeKind,
  getAmountCause,
  getChangedKinds,
  getChangeRows,
  getLiveSnapshot,
  getPositionLine,
  getSaveRows,
  getShareRows,
  getSummaryLabel,
  getVersions,
  isQuietSave,
  resolvePerson,
} from "@/features/expenseDetail/editHistory/helpers/editHistoryHelpers";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
import { ExpenseRevision, ExpenseSnapshot } from "@/types/TExpenseRevision";

const member = (id: string, name: string, isOwner = false): Member => ({
  id,
  tripId: "t1",
  name,
  isOwner,
  memberColor: "sand",
  paymentQr: null,
  createdAt: 0,
});
const members = [
  member("you", "March", true),
  member("ana", "Ana"),
  member("ben", "Ben"),
];

const split = (
  memberId: string,
  individualAmount: number,
  shares: number | null = null,
  paidIndividualAmount: number | null = null,
) => ({ memberId, individualAmount, shares, paidIndividualAmount });

const snapshot = (over: Partial<ExpenseSnapshot> = {}): ExpenseSnapshot => ({
  version: 2,
  amount: 24800,
  description: "Dinner",
  activityId: "food",
  date: "2026-10-12",
  splitMethod: "equally",
  paidByMemberId: "you",
  paidCurrencyCode: null,
  paidAmount: null,
  rate: null,
  splits: [split("you", 8268), split("ana", 8266), split("ben", 8266)],
  people: [],
  ...over,
});

describe("getLiveSnapshot and getVersions", () => {
  const expense: Expense = {
    id: "e1",
    tripId: "t1",
    paidByMemberId: "you",
    amount: 30000,
    description: "",
    activity: ACTIVITIES[1],
    date: "2026-10-12",
    splitMethod: "equally",
    createdAt: 0,
    splits: [
      {
        id: "s1",
        expenseId: "e1",
        ...split("ana", 30000),
        paidIndividualAmount: null,
      },
    ],
    paid: null,
  };

  it("turns the live expense into the newest version", () => {
    expect(getLiveSnapshot(expense, members)).toEqual(
      snapshot({
        amount: 30000,
        description: null,
        activityId: ACTIVITIES[1].id,
        splits: [split("ana", 30000)],
        people: [
          { id: "you", name: "March", color: "sand" },
          { id: "ana", name: "Ana", color: "sand" },
        ],
      }),
    );
  });

  it("puts the live version after the revisions, oldest first", () => {
    const revision = (id: string, amount: number): ExpenseRevision => ({
      id,
      expenseId: "e1",
      createdAt: 0,
      snapshot: snapshot({ amount }),
    });
    const versions = getVersions(
      [revision("r1", 1), revision("r2", 2)],
      snapshot({ amount: 3 }),
    );
    expect(versions.map((v) => v.amount)).toEqual([1, 2, 3]);
  });
});

describe("getChangedKinds", () => {
  const byAmounts = snapshot({ splitMethod: "amounts" });
  const byShares = snapshot({
    splitMethod: "shares",
    splits: [split("you", 16533, 2), split("ana", 8267, 1)],
  });

  it.each<[string, ExpenseSnapshot, ExpenseSnapshot, string[]]>([
    ["amount", snapshot(), snapshot({ amount: 30000 }), ["amount"]],
    ["split method", snapshot(), byAmounts, ["split"]],
    [
      "people",
      snapshot(),
      snapshot({ splits: [split("you", 12400), split("ana", 12400)] }),
      ["people"],
    ],
    ["paid by", snapshot(), snapshot({ paidByMemberId: "ana" }), ["paidBy"]],
    [
      "description",
      snapshot(),
      snapshot({ description: null }),
      ["description"],
    ],
    ["activity", snapshot(), snapshot({ activityId: "lodging" }), ["activity"]],
    ["date", snapshot(), snapshot({ date: "2026-10-13" }), ["date"]],
    [
      "amounts split with a moved amount",
      byAmounts,
      snapshot({
        splitMethod: "amounts",
        splits: [split("you", 8266), split("ana", 8268), split("ben", 8266)],
      }),
      ["split"],
    ],
    [
      "changed share count",
      byShares,
      snapshot({
        splitMethod: "shares",
        splits: [split("you", 12400, 1), split("ana", 12400, 1)],
      }),
      ["split"],
    ],
    [
      "equal split with a new total",
      snapshot(),
      snapshot({
        amount: 30000,
        splits: [split("you", 10000), split("ana", 10000), split("ben", 10000)],
      }),
      ["amount"],
    ],
    [
      "amount and people, in order",
      snapshot(),
      snapshot({
        amount: 30000,
        splits: [split("you", 15000), split("ana", 15000)],
      }),
      ["amount", "people"],
    ],
  ])("names the %s change", (_, a, b, kinds) => {
    expect(getChangedKinds(a, b)).toEqual(kinds);
  });

  // €20 on a yen trip, split by amounts: you €8, Ana €12
  const euros = (rate: number, you: number, ana: number) =>
    snapshot({
      amount: you + ana,
      splitMethod: "amounts",
      paidCurrencyCode: "EUR",
      paidAmount: 20,
      rate,
      splits: [split("you", you, null, 8), split("ana", ana, null, 12)],
    });

  it.each<[string, ExpenseSnapshot, ExpenseSnapshot, string[]]>([
    [
      "rate-only change to a split by amounts",
      euros(162, 1296, 1944),
      euros(165.5, 1324, 1986),
      ["amount"],
    ],
    [
      "rate-only change that keeps the total",
      euros(162, 1296, 1944),
      euros(162.001, 1296, 1944),
      ["amount"],
    ],
    [
      "typed euro amount moved",
      euros(162, 1296, 1944),
      snapshot({
        ...euros(162, 1296, 1944),
        splits: [split("you", 1620, null, 10), split("ana", 1620, null, 10)],
      }),
      ["split"],
    ],
    [
      "currency change with the same total",
      snapshot({
        amount: 3240,
        splitMethod: "amounts",
        splits: [split("you", 1296), split("ana", 1944)],
      }),
      euros(162, 1296, 1944),
      ["amount"],
    ],
    [
      "currency change with a new method",
      snapshot({
        amount: 3240,
        splits: [split("you", 1620), split("ana", 1620)],
      }),
      euros(162, 1296, 1944),
      ["amount", "split"],
    ],
  ])("names the %s under the lens", (_, a, b, kinds) => {
    expect(getChangedKinds(a, b)).toEqual(kinds);
  });
});

describe("getSummaryLabel", () => {
  it.each<[ChangeKind[], string, string]>([
    [["amount"], "Amount", "Amount"],
    [["amount", "people"], "Amount and people", "Amount and people"],
    [
      ["amount", "split", "people"],
      "Amount, split and 1 more",
      "Amount, split and people",
    ],
    [
      ["amount", "split", "people", "paidBy"],
      "Amount, split and 2 more",
      "Amount, split, people and paid by",
    ],
    [
      [
        "amount",
        "split",
        "people",
        "paidBy",
        "description",
        "activity",
        "date",
      ],
      "Amount, split and 5 more",
      "Amount, split, people, paid by, description, activity and date",
    ],
  ])("names %j", (kinds, short, full) => {
    expect(getSummaryLabel(kinds)).toEqual({ short, full });
  });
});

describe("isQuietSave", () => {
  it("is quiet when only description, activity or date changed", () => {
    expect(isQuietSave(["description", "activity", "date"])).toBe(true);
  });

  it("isn't quiet when the amount changed too", () => {
    expect(isQuietSave(["amount", "date"])).toBe(false);
  });
});

describe("getSaveRows", () => {
  const jpy = { symbol: "¥", decimalDigits: 0 } as Currency;
  const at = (day: number, hours: number) =>
    new Date(2026, 9, day, hours, 14).getTime();

  const expense: Expense = {
    id: "e1",
    tripId: "t1",
    paidByMemberId: "you",
    amount: 30000,
    description: "Dinner in Pontocho",
    activity: ACTIVITIES[1],
    date: "2026-10-12",
    splitMethod: "equally",
    createdAt: at(12, 8) / 1000, // seconds, as the column stores it
    splits: [
      {
        id: "s1",
        expenseId: "e1",
        ...split("you", 15000),
        paidIndividualAmount: null,
      },
      {
        id: "s2",
        expenseId: "e1",
        ...split("ana", 15000),
        paidIndividualAmount: null,
      },
    ],
    paid: null,
  };
  const edited = snapshot({
    amount: 30000,
    activityId: ACTIVITIES[1].id,
    splits: [split("you", 15000), split("ana", 15000)],
  });
  const original = snapshot({ activityId: ACTIVITIES[1].id });
  const revision = (
    id: string,
    createdAt: number,
    snap: ExpenseSnapshot,
  ): ExpenseRevision => ({ id, expenseId: "e1", createdAt, snapshot: snap });

  const rowsFor = (revisions: ExpenseRevision[]) =>
    getSaveRows({
      revisions,
      expense,
      members,
      currency: jpy,
      uses24h: true,
    });

  it("lists the saves newest first, then Created", () => {
    expect(
      rowsFor([
        revision("r1", at(13, 9), original),
        revision("r2", at(14, 21), edited),
      ]),
    ).toEqual([
      {
        kind: "save",
        id: "r2",
        summary: "Description",
        time: "Oct 14, 21:14",
        total: "¥30,000",
        totalChanged: false,
        quiet: true,
        accessibilityLabel: "Description changed, Oct 14, 21:14, total ¥30,000",
        changes: expect.any(Array),
        shares: null,
        position: null,
      },
      {
        kind: "save",
        id: "r1",
        summary: "Amount and people",
        time: "Oct 13, 09:14",
        total: "¥30,000",
        totalChanged: true,
        quiet: false,
        accessibilityLabel:
          "Amount and people changed, Oct 13, 09:14, total ¥30,000, +¥15,000 you're owed",
        changes: expect.any(Array),
        shares: expect.any(Array),
        position: expect.objectContaining({
          short: "+¥15,000 you're owed",
          tone: "owe",
        }),
      },
      {
        kind: "created",
        time: "Oct 12, 08:14",
        total: "¥24,800",
        accessibilityLabel: "Created, Oct 12, 08:14, ¥24,800",
      },
    ]);
  });

  it("gives one save and Created for one revision", () => {
    const rows = rowsFor([revision("r1", at(13, 9), original)]);
    expect(rows.map((row) => row.kind)).toEqual(["save", "created"]);
  });
});

describe("resolvePerson", () => {
  const stored = (name: string) =>
    snapshot({ people: [{ id: "tom", name, color: "teal" }] });

  it("shows a renamed member's current name and color", () => {
    expect(resolvePerson("ana", [member("ana", "Anna")], [snapshot()])).toEqual(
      { id: "ana", name: "Anna", color: "sand", isYou: false },
    );
  });

  it("reads the owner as You", () => {
    expect(resolvePerson("you", members, [])).toEqual({
      id: "you",
      name: "You",
      color: "sand",
      isYou: true,
    });
  });

  it("shows a deleted member as the newest snapshot stored them", () => {
    expect(
      resolvePerson("tom", members, [stored("Tom"), stored("Tommy")]),
    ).toEqual({ id: "tom", name: "Tommy", color: "teal", isYou: false });
  });

  it("falls back when no version names the id", () => {
    expect(resolvePerson("tom", members, [snapshot()])).toEqual({
      id: "tom",
      name: "Removed person",
      color: "sand",
      isYou: false,
    });
  });
});

describe("getAmountCause", () => {
  const trip: Currency = {
    name: "Japanese Yen",
    code: "JPY",
    symbol: "¥",
    decimalDigits: 0,
  };
  const paid = (
    paidCurrencyCode: string,
    paidAmount: number,
    rate: number,
    amount: number,
  ) => snapshot({ amount, paidCurrencyCode, paidAmount, rate });
  const inYen = snapshot({ amount: 3240 });

  // The spec's table (Edit history), one row each
  it.each<[string, ExpenseSnapshot, ExpenseSnapshot, string]>([
    [
      "paid amount €20 → €25",
      paid("EUR", 20, 162, 3240),
      paid("EUR", 25, 162, 4050),
      "€20.00 → €25.00 · €1 = ¥162.0",
    ],
    [
      "rate 162 → 165.5",
      paid("EUR", 20, 162, 3240),
      paid("EUR", 20, 165.5, 3310),
      "€20.00 · €1 = ¥162.0 → ¥165.5",
    ],
    [
      "currency € → ₩ and the amount",
      paid("EUR", 20, 162, 3240),
      paid("KRW", 20000, 0.1093, 2186),
      "€20.00 → ₩20,000 · rate ¥162.0 → ¥0.1093",
    ],
    [
      "amount and rate",
      paid("EUR", 20, 162, 3240),
      paid("EUR", 25, 165.5, 4138),
      "€20.00 → €25.00 · ¥162.0 → ¥165.5",
    ],
    [
      "trip currency → euro",
      inYen,
      paid("EUR", 20, 162, 3240),
      "Paid in Japanese Yen → €20.00 at ¥162.0",
    ],
    [
      "rate 162.00 → 162.001, printed as stored",
      paid("EUR", 20, 162, 3240),
      paid("EUR", 20, 162.001, 3240),
      "€20.00 · €1 = ¥162 → ¥162.001",
    ],
  ])("describes %s", (_, a, b, line) => {
    expect(getAmountCause(a, b, trip)).toBe(line);
  });

  it("describes euro → trip currency", () => {
    expect(getAmountCause(paid("EUR", 20, 162, 3240), inYen, trip)).toBe(
      "€20.00 at ¥162.0 → Paid in Japanese Yen",
    );
  });

  it("is null when both versions are in the trip currency", () => {
    expect(getAmountCause(inYen, snapshot({ amount: 4000 }), trip)).toBeNull();
  });
});

describe("getChangeRows", () => {
  const rows = (a: ExpenseSnapshot, b: ExpenseSnapshot) =>
    getChangeRows(a, b, {
      members,
      snapshots: [a, b],
      currency: { symbol: "¥", decimalDigits: 0 } as Currency,
      now: new Date(2026, 11, 1),
    });
  const text = (kind: string, from: string, to: string) => ({
    kind,
    from,
    to,
    fromLabel: from,
    toLabel: to,
  });
  const two = [split("you", 12400), split("ana", 12400)];

  it("formats both amounts", () => {
    expect(rows(snapshot(), snapshot({ amount: 30000 }))).toEqual([
      text("amount", "¥24,800", "¥30,000"),
    ]);
  });

  it("adds the cause line to the amount row under a lens", () => {
    const euros = (rate: number, amount: number) =>
      snapshot({ amount, paidCurrencyCode: "EUR", paidAmount: 20, rate });

    expect(rows(euros(162, 3240), euros(165.5, 3310))).toEqual([
      {
        ...text("amount", "¥3,240", "¥3,310"),
        cause: "€20.00 · €1 = ¥162.0 → ¥165.5",
      },
    ]);
  });

  it("prints an unchanged total once, with the cause", () => {
    const euros = (rate: number) =>
      snapshot({ amount: 3240, paidCurrencyCode: "EUR", paidAmount: 20, rate });

    expect(rows(euros(162), euros(162.001))).toEqual([
      {
        kind: "amount",
        from: "",
        to: "¥3,240, unchanged",
        fromLabel: "",
        toLabel: "¥3,240, unchanged",
        cause: "€20.00 · €1 = ¥162 → ¥162.001",
      },
    ]);
  });

  it("shows an empty description as a dash read as none", () => {
    expect(rows(snapshot({ description: null }), snapshot())).toEqual([
      {
        kind: "description",
        from: "—",
        to: "Dinner",
        fromLabel: "none",
        toLabel: "Dinner",
      },
    ]);
  });

  it("names the activities", () => {
    expect(rows(snapshot(), snapshot({ activityId: "lodging" }))).toEqual([
      text("activity", "Food", "Lodging"),
    ]);
  });

  it("formats both dates", () => {
    expect(rows(snapshot(), snapshot({ date: "2026-10-13" }))).toEqual([
      text("date", "Oct 12", "Oct 13"),
    ]);
  });

  it("resolves both payers", () => {
    expect(rows(snapshot(), snapshot({ paidByMemberId: "ana" }))).toEqual([
      {
        kind: "paidBy",
        from: { id: "you", name: "You", color: "sand", isYou: true },
        to: { id: "ana", name: "Ana", color: "sand", isYou: false },
      },
    ]);
  });

  it.each<[string, ExpenseSnapshot, ExpenseSnapshot, string]>([
    ["a leaver", snapshot(), snapshot({ splits: two }), "3 → 2 · Ben left"],
    ["a joiner", snapshot({ splits: two }), snapshot(), "2 → 3 · Ben joined"],
    [
      "both",
      snapshot(),
      snapshot({
        splits: [split("you", 8268), split("ana", 8266), split("tom", 8266)],
        people: [{ id: "tom", name: "Tom", color: "teal" }],
      }),
      "3 → 3 · Tom joined, Ben left",
    ],
  ])("names %s in the people row", (_, a, b, line) => {
    expect(rows(a, b)).toEqual([
      { kind: "people", text: line, accessibilityLabel: line },
    ]);
  });

  it("names both methods, with the share total for shares", () => {
    const shares = snapshot({
      splitMethod: "shares",
      splits: [
        split("you", 9920, 2),
        split("ana", 9920, 2),
        split("ben", 4960, 1),
      ],
    });
    expect(rows(snapshot(), shares)).toEqual([
      { kind: "split", from: "Equally", to: "By shares · 5 shares" },
    ]);
    expect(rows(snapshot({ splitMethod: "amounts" }), snapshot())).toEqual([
      { kind: "split", from: "By amounts", to: "Equally" },
    ]);
  });

  it("keeps the summary order", () => {
    const after = snapshot({ date: "2026-10-13", amount: 30000, splits: two });
    expect(rows(snapshot(), after).map((row) => row.kind)).toEqual([
      "amount",
      "people",
      "date",
    ]);
  });
});

const yen = { symbol: "¥", decimalDigits: 0 } as Currency;
const halves = [split("you", 15000), split("ana", 15000)];

describe("getShareRows", () => {
  const rows = (a: ExpenseSnapshot, b: ExpenseSnapshot) =>
    getShareRows(a, b, members, "you", yen);
  const after = snapshot({ amount: 30000, splits: halves });

  it("lists the newer split, then who left with a dash", () => {
    expect(rows(snapshot(), after)).toEqual([
      expect.objectContaining({
        from: "¥8,268",
        to: "¥15,000",
        delta: "+¥6,732",
        badge: null,
        isYou: true,
        tone: "owe",
      }),
      expect.objectContaining({ delta: "+¥6,734", tone: null }),
      {
        person: { id: "ben", name: "Ben", color: "sand", isYou: false },
        from: "¥8,266",
        to: "—",
        delta: "−¥8,266",
        badge: "left",
        sharesSuffix: null,
        isYou: false,
        tone: null,
        accessibilityLabel: "Ben, Left, ¥8,266 → —, not in split, −¥8,266",
      },
    ]);
  });

  it("marks who joined, with a dash for the share before", () => {
    expect(rows(after, snapshot())?.[2]).toEqual(
      expect.objectContaining({
        from: "—",
        to: "¥8,266",
        badge: "joined",
        accessibilityLabel: "Ben, Joined, — → ¥8,266, not in split, +¥8,266",
      }),
    );
  });

  it("is null when no share moved", () => {
    expect(rows(snapshot(), snapshot({ description: "Lunch" }))).toBeNull();
  });

  it("names the share counts when the newer version splits by shares", () => {
    const shares = snapshot({
      splitMethod: "shares",
      splits: [split("you", 16534, 2), split("ana", 8266, 1)],
    });
    expect(rows(snapshot(), shares)?.map((r) => r.sharesSuffix)).toEqual([
      "· 2 shares",
      "· 1 share",
      null,
    ]);
    // Ana's share didn't move: no change to show
    expect(rows(snapshot(), shares)?.[1].delta).toBe("");
  });

  it("colors your row green when your share fell", () => {
    expect(rows(after, snapshot())?.[0].tone).toBe("get");
  });
});

describe("getPositionLine", () => {
  const line = (a: ExpenseSnapshot, b: ExpenseSnapshot) =>
    getPositionLine(a, b, "you", yen);
  const anaPaid = (over: Partial<ExpenseSnapshot> = {}) =>
    snapshot({ paidByMemberId: "ana", ...over });
  const without = [split("ana", 12400), split("ben", 12400)];

  it("words a lower share when someone else paid", () => {
    const lower = anaPaid({
      splits: [split("you", 6468), split("ana", 18332)],
    });
    expect(line(anaPaid(), lower)).toEqual({
      text: "Your share fell ¥1,800",
      amount: "¥1,800",
      tone: "get",
      short: "−¥1,800 your share",
    });
  });

  it("measures from zero when you weren't in the split before", () => {
    expect(line(anaPaid({ splits: without }), anaPaid())).toEqual({
      text: "Your share rose ¥8,268",
      amount: "¥8,268",
      tone: "owe",
      short: "+¥8,268 your share",
    });
  });

  it("measures to zero when you left", () => {
    expect(line(anaPaid(), anaPaid({ splits: without }))?.text).toBe(
      "Your share fell ¥8,268",
    );
  });

  it("states what you're owed when you paid", () => {
    const after = snapshot({ amount: 30000, splits: halves });
    expect(line(snapshot(), after)).toEqual({
      text: "You're now owed ¥15,000",
      amount: "¥15,000",
      tone: "owe",
      short: "+¥15,000 you're owed",
    });
    expect(line(after, snapshot())?.tone).toBe("get");
  });

  it("states what you owe once the payer moved away from you", () => {
    expect(line(snapshot(), anaPaid())).toEqual({
      text: "You now owe ¥8,268",
      amount: "¥8,268",
      tone: "owe",
      short: "−¥8,268 you owe",
    });
  });

  it("states what you're owed once the payer moved to you", () => {
    expect(line(anaPaid(), snapshot())).toEqual({
      text: "You're now owed ¥16,532",
      amount: "¥16,532",
      tone: "get",
      short: "+¥16,532 you're owed",
    });
  });

  it("says even when nothing is left to settle", () => {
    expect(
      line(snapshot(), snapshot({ splits: [split("you", 24800)] })),
    ).toEqual({
      text: "You're even on this expense",
      amount: "",
      tone: "owe",
      short: "even",
    });
  });

  it("is null when nothing moved for you", () => {
    expect(line(snapshot(), snapshot({ description: "Lunch" }))).toBeNull();
    expect(line(anaPaid(), anaPaid({ date: "2026-10-13" }))).toBeNull();
  });
});
