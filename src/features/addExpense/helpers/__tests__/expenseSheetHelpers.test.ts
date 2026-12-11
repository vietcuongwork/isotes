import { ACTIVITIES } from "@/domain/activities";
import { CURRENCY_OPTIONS } from "@/domain/currencies";
import { draftInitialState } from "@/stores/useExpenseSheetStore";
import { ExpenseDraft, Member } from "@/types/TExpense";

import {
  getAddBaseline,
  getIsDraftChanged,
  getSaveValues,
  validateExpenseSheet,
} from "../expenseSheetHelpers";

jest.mock("@marceloterreiro/flash-calendar", () => ({
  toDateId: () => "2026-10-12",
}));

function member(id: string, isOwner = false): Member {
  return {
    id,
    tripId: "t1",
    name: id,
    isOwner,
    memberColor: "sand",
    paymentQr: null,
    createdAt: 0,
  };
}

const members = [member("you", true), member("ana"), member("ben")];
const EURO = CURRENCY_OPTIONS.find((c) => c.code === "EUR") ?? null;
const context = { members, decimalDigits: 0 };

describe("getIsDraftChanged in Add", () => {
  const seeded = getAddBaseline(members);
  const isChanged = (patch: Partial<ExpenseDraft>) =>
    getIsDraftChanged(
      { ...seeded, ...patch },
      getAddBaseline(members),
      context,
    );

  it("is false for a seeded, untouched draft", () => {
    expect(isChanged({})).toBe(false);
  });

  it.each<[string, Partial<ExpenseDraft>]>([
    ["a typed amount", { amount: "12" }],
    ["a new payer", { paidByMemberId: "ana" }],
    ["a removed member", { selectedMemberIds: ["you", "ana"] }],
    ["a changed method", { splitMethod: "shares" }],
  ])("is true after %s", (_, patch) => {
    expect(isChanged(patch)).toBe(true);
  });

  it("is false for the empty draft before the members load", () => {
    expect(
      getIsDraftChanged(draftInitialState, getAddBaseline([]), {
        members: [],
        decimalDigits: 0,
      }),
    ).toBe(false);
  });
});

describe("getIsDraftChanged against a saved expense", () => {
  const saved: ExpenseDraft = {
    amount: "24,800",
    description: "Dinner",
    date: "2026-10-10",
    activity: ACTIVITIES[1],
    paidByMemberId: "you",
    splitMethod: "amounts",
    selectedMemberIds: ["you", "ana", "ben"],
    splitAmounts: { you: "8,268", ana: "8,266", ben: "8,266" },
    splitShares: { you: 1, ana: 1, ben: 1 },
    paidCurrency: null,
    rateInput: "",
    rateSource: { kind: "none" },
  };
  const isChanged = (patch: Partial<ExpenseDraft>) =>
    getIsDraftChanged({ ...saved, ...patch }, saved, context);

  it("is false for the same amount typed without grouping", () => {
    expect(isChanged({ amount: "24800" })).toBe(false);
  });

  it("is false for amounts typed to what the auto split gives", () => {
    const auto: ExpenseDraft = { ...saved, splitAmounts: {} };

    expect(
      getIsDraftChanged(
        { ...auto, splitAmounts: { ana: "8,266", ben: "8,266" } },
        auto,
        context,
      ),
    ).toBe(false);
  });

  it("is false when the selected members are in another order", () => {
    expect(isChanged({ selectedMemberIds: ["ben", "ana", "you"] })).toBe(false);
  });

  it("is true after a new date", () => {
    expect(isChanged({ date: "2026-10-11" })).toBe(true);
  });

  it("is false again once a change is undone", () => {
    expect(isChanged({ description: "Lunch" })).toBe(true);
    expect(isChanged({ description: "Dinner" })).toBe(false);
  });
});

describe("getSaveValues", () => {
  const four = [...members, member("cam")];
  const yen = { members: four, decimalDigits: 0 };
  const base: ExpenseDraft = {
    ...getAddBaseline(four),
    amount: "20",
    paidByMemberId: "you",
  };
  const euroDraft = (patch: Partial<ExpenseDraft> = {}): ExpenseDraft => ({
    ...base,
    paidCurrency: EURO,
    rateInput: "162",
    ...patch,
  });
  const amounts = (values: ReturnType<typeof getSaveValues>["splits"]) =>
    values.map((row) => row.individualAmount);

  it("saves a trip-currency draft as today, with the paid fields null", () => {
    const { data, splits } = getSaveValues(base, yen);

    expect(data).toMatchObject({
      amount: 20,
      paidCurrencyCode: null,
      paidAmount: null,
      rate: null,
    });
    expect(amounts(splits)).toEqual([5, 5, 5, 5]);
  });

  it("converts €20 at 162, split equally among 4, to ¥3,240 in four ¥810s", () => {
    const { data, splits } = getSaveValues(euroDraft(), yen);

    expect(data).toMatchObject({
      amount: 3240,
      paidCurrencyCode: "EUR",
      paidAmount: 20,
      rate: 162,
    });
    expect(amounts(splits)).toEqual([810, 810, 810, 810]);
  });

  it("splits the converted total by shares 2:1:1", () => {
    const { splits } = getSaveValues(
      euroDraft({
        splitMethod: "shares",
        selectedMemberIds: ["you", "ana", "ben"],
        splitShares: { you: 2, ana: 1, ben: 1 },
      }),
      yen,
    );

    expect(amounts(splits)).toEqual([1620, 810, 810]);
  });

  it("converts amounts typed in euros, keeping the euros on each row", () => {
    const { splits } = getSaveValues(
      euroDraft({
        splitMethod: "amounts",
        selectedMemberIds: ["you", "ana"],
        splitAmounts: { you: "12", ana: "8" },
      }),
      yen,
    );

    expect(splits).toEqual([
      expect.objectContaining({
        memberId: "you",
        individualAmount: 1944,
        paidIndividualAmount: 12,
      }),
      expect.objectContaining({
        memberId: "ana",
        individualAmount: 1296,
        paidIndividualAmount: 8,
      }),
    ]);
  });

  it("counts a rate-only change as a change", () => {
    expect(
      getIsDraftChanged(euroDraft({ rateInput: "165.5" }), euroDraft(), yen),
    ).toBe(true);
  });

  it("counts the same rate typed with a trailing zero as no change", () => {
    expect(
      getIsDraftChanged(euroDraft({ rateInput: "162.0" }), euroDraft(), yen),
    ).toBe(false);
  });
});

describe("validateExpenseSheet", () => {
  const DONG = CURRENCY_OPTIONS.find((c) => c.code === "VND") ?? null;
  const draft: ExpenseDraft = {
    ...getAddBaseline(members),
    amount: "20",
    paidByMemberId: "you",
  };
  const validate = (patch: Partial<ExpenseDraft>) =>
    validateExpenseSheet({ ...draft, ...patch, ...context });

  it("finds nothing wrong with a trip-currency draft", () => {
    expect(validate({})).toEqual({
      amount: false,
      paidByMemberId: false,
      split: false,
      rate: false,
    });
  });

  it("flags the rate of a euro draft with no rate", () => {
    expect(validate({ paidCurrency: EURO, rateInput: "" }).rate).toBe(true);
  });

  it("flags the amount when ₫1 at 0.005912 converts to ¥0", () => {
    const errors = validate({
      amount: "1",
      paidCurrency: DONG,
      rateInput: "0.005912",
    });

    expect(errors.amount).toBe(true);
    expect(errors.rate).toBe(false);
  });

  it("flags the amount when the converted total has too many digits", () => {
    expect(
      validate({
        amount: "999,999,999,999",
        paidCurrency: DONG,
        rateInput: "99,999",
      }).amount,
    ).toBe(true);
  });

  it("accepts €12 + €8 of €20 split by amounts", () => {
    expect(
      validate({
        paidCurrency: EURO,
        rateInput: "162",
        splitMethod: "amounts",
        selectedMemberIds: ["you", "ana"],
        splitAmounts: { you: "12", ana: "8" },
      }).split,
    ).toBe(false);
  });

  it("checks the euro sum in cents, though yen has no decimals", () => {
    expect(
      validate({
        paidCurrency: EURO,
        rateInput: "162",
        splitMethod: "amounts",
        selectedMemberIds: ["you", "ana"],
        splitAmounts: { you: "12.30", ana: "7.60" },
      }).split,
    ).toBe(true);
  });
});
