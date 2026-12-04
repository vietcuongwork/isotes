import { ACTIVITIES } from "@/domain/activities";
import {
  ChangeKind,
  getChangedKinds,
  getChangeRows,
  getEditedCountLabel,
  getLiveSnapshot,
  getSaveRows,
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
) => ({ memberId, individualAmount, shares });

const snapshot = (over: Partial<ExpenseSnapshot> = {}): ExpenseSnapshot => ({
  version: 1,
  amount: 24800,
  description: "Dinner",
  activityId: "food",
  date: "2026-10-12",
  splitMethod: "equally",
  paidByMemberId: "you",
  splits: [split("you", 8268), split("ana", 8266), split("ben", 8266)],
  people: [],
  ...over,
});

describe("getEditedCountLabel", () => {
  it.each([
    [1, "Edited once"],
    [2, "Edited twice"],
    [3, "Edited 3 times"],
    [12, "Edited 12 times"],
  ])("words %i saves as %s", (count, label) => {
    expect(getEditedCountLabel(count)).toBe(label);
  });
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
    splits: [{ id: "s1", expenseId: "e1", ...split("ana", 30000) }],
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
      { id: "s1", expenseId: "e1", ...split("you", 15000) },
      { id: "s2", expenseId: "e1", ...split("ana", 15000) },
    ],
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
          "Amount and people changed, Oct 13, 09:14, total ¥30,000",
        changes: expect.any(Array),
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
