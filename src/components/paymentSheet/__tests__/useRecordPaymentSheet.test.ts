import { act, renderHook, waitFor } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";
import { deletePayment, insertPayment, updatePayment } from "@/db/payments";
import { PaymentSheetMode, TransferRow, TPayment } from "@/types/TPayment";
import useRecordPaymentSheet from "@/components/paymentSheet/useRecordPaymentSheet";
import { Currency } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";

jest.mock("@/db/payments", () => ({
  insertPayment: jest.fn(),
  updatePayment: jest.fn(),
  deletePayment: jest.fn(),
}));
// flash-calendar pulls flash-list ESM, which Jest doesn't transform
jest.mock("@marceloterreiro/flash-calendar", () => ({
  toDateId: () => "2026-12-09",
}));
jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: "success" },
}));
const mockInsertPayment = jest.mocked(insertPayment);
const mockUpdatePayment = jest.mocked(updatePayment);
const mockDeletePayment = jest.mocked(deletePayment);
const mockNotification = jest.mocked(Haptics.notificationAsync);

const JPY: Currency = {
  name: "Japanese Yen",
  code: "JPY",
  symbol: "¥",
  decimalDigits: 0,
};
const member = (id: string, name: string, isOwner = false): Member => ({
  id,
  tripId: "t1",
  name,
  isOwner,
  memberColor: "sand",
  paymentQr: null,
  createdAt: 0,
});
const tomPaysYou: TransferRow = {
  key: "t-y",
  from: member("t", "Tom"),
  to: member("y", "You", true),
  sentence: "Tom pays you",
  amount: "¥9,200",
  amountValue: 9_200,
};
const saved: TPayment = {
  id: "p1",
  tripId: "t1",
  fromMemberId: "t",
  toMemberId: "y",
  amount: 9_200,
  method: "cash",
  note: null,
  date: "2026-12-09",
  createdAt: 0,
};

// Tom owes You 9,200 and nobody else is open, so paying it in full clears the trip
const lastNets = [
  { memberId: "y", net: 9_200 },
  { memberId: "t", net: -9_200 },
];

beforeEach(() => {
  mockNotification.mockClear();
  mockInsertPayment.mockReset();
  mockInsertPayment.mockResolvedValue(saved);
});

describe("useRecordPaymentSheet", () => {
  it("saves the prefilled transfer as cash today, then reports the payment", async () => {
    const onSaved = jest.fn();
    const { result } = await renderHook(() =>
      useRecordPaymentSheet({
        mode: { kind: "route", transfer: tomPaysYou },
        tripId: "t1",
        currency: JPY,
        nets: lastNets,
        onSaved,
        onClose: jest.fn(),
      }),
    );

    await act(() => result.current.save());

    expect(mockInsertPayment).toHaveBeenCalledTimes(1);
    expect(mockInsertPayment).toHaveBeenCalledWith({
      tripId: "t1",
      fromMemberId: "t",
      toMemberId: "y",
      amount: 9_200,
      method: "cash",
      note: null,
      date: "2026-12-09",
    });
    expect(onSaved).toHaveBeenCalledWith(saved, { cleared: true });
  });

  it("saves nothing while the amount is blank", async () => {
    const onSaved = jest.fn();
    const { result } = await renderHook(() =>
      useRecordPaymentSheet({
        mode: { kind: "route", transfer: tomPaysYou },
        tripId: "t1",
        currency: JPY,
        nets: lastNets,
        onSaved,
        onClose: jest.fn(),
      }),
    );

    await act(async () => result.current.setAmountInput(""));
    expect(result.current.view.canSave).toBe(false);
    await act(() => result.current.save());

    expect(mockInsertPayment).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("offers Save on a prefilled route once the form validates, and drops it on a blank amount", async () => {
    const { result } = await renderHook(() =>
      useRecordPaymentSheet({
        mode: { kind: "route", transfer: tomPaysYou },
        tripId: "t1",
        currency: JPY,
        nets: lastNets,
        onClose: jest.fn(),
      }),
    );

    await waitFor(() => expect(result.current.canSave).toBe(true));
    await act(async () => result.current.setAmountInput(""));
    expect(result.current.canSave).toBe(false);
  });

  it("buzzes once with Success on the save that clears the trip", async () => {
    const onSaved = jest.fn();
    const { result } = await renderHook(() =>
      useRecordPaymentSheet({
        mode: { kind: "route", transfer: tomPaysYou },
        tripId: "t1",
        currency: JPY,
        nets: lastNets,
        onSaved,
        onClose: jest.fn(),
      }),
    );

    await act(() => result.current.save());

    expect(mockNotification).toHaveBeenCalledTimes(1);
    expect(mockNotification).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  it("never buzzes on a partial payment", async () => {
    const onSaved = jest.fn();
    const { result } = await renderHook(() =>
      useRecordPaymentSheet({
        mode: { kind: "route", transfer: tomPaysYou },
        tripId: "t1",
        currency: JPY,
        nets: lastNets,
        onSaved,
        onClose: jest.fn(),
      }),
    );

    await act(async () => result.current.setAmountInput("5000"));
    await act(() => result.current.save());

    expect(mockNotification).not.toHaveBeenCalled();
    expect(onSaved).toHaveBeenCalledWith(saved, { cleared: false });
  });
});

describe("useRecordPaymentSheet, edit mode", () => {
  const editMode: PaymentSheetMode = {
    kind: "edit",
    payment: { ...saved, amount: 500 },
    payer: tomPaysYou.from,
    payee: tomPaysYou.to,
    owedWithout: 500,
    afterText: "square",
  };
  const setup = (onClose = jest.fn()) =>
    renderHook(() =>
      useRecordPaymentSheet({
        mode: editMode,
        tripId: "t1",
        currency: JPY,
        nets: [],
        onClose,
      }),
    );

  beforeEach(() => {
    mockUpdatePayment.mockReset();
    mockDeletePayment.mockReset();
    mockUpdatePayment.mockResolvedValue({ kind: "updated", payment: saved });
    mockDeletePayment.mockResolvedValue({ kind: "deleted" });
  });

  it("can't save untouched, can after a change, can't after changing back", async () => {
    const { result } = await setup();
    expect(result.current.canSave).toBe(false);

    await act(async () => result.current.setMethod("bank"));
    expect(result.current.canSave).toBe(true);

    await act(async () => result.current.setMethod("cash"));
    expect(result.current.canSave).toBe(false);
  });

  it("saves the changed fields, then closes", async () => {
    const onClose = jest.fn();
    const { result } = await setup(onClose);

    await act(async () => result.current.setAmountInput("400"));
    await act(() => result.current.save());

    expect(mockUpdatePayment).toHaveBeenCalledWith("p1", {
      amount: 400,
      method: "cash",
      note: null,
      date: "2026-12-09",
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockInsertPayment).not.toHaveBeenCalled();
  });

  it("still closes when the payment is already gone", async () => {
    mockUpdatePayment.mockResolvedValue({ kind: "not-found" });
    const onClose = jest.fn();
    const { result } = await setup(onClose);

    await act(async () => result.current.setAmountInput("400"));
    await act(() => result.current.save());

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("remove deletes the payment, then closes", async () => {
    const onClose = jest.fn();
    const { result } = await setup(onClose);

    await act(() => result.current.remove());

    expect(mockDeletePayment).toHaveBeenCalledWith("p1");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("useRecordPaymentSheet, free mode", () => {
  const you = tomPaysYou.to;
  const tom = tomPaysYou.from;
  const mai = member("m", "Mai");
  const freeMode: PaymentSheetMode = {
    kind: "free",
    payer: mai,
    payees: [you, tom],
    owedTotal: 3_000,
  };
  // Mai owes 3,000; You is owed 3,000 and Tom is square
  const nets = [
    { memberId: "y", net: 3_000 },
    { memberId: "t", net: 0 },
    { memberId: "m", net: -3_000 },
  ];
  const setup = (onClose = jest.fn(), onSaved = jest.fn()) =>
    renderHook(() =>
      useRecordPaymentSheet({
        mode: freeMode,
        tripId: "t1",
        currency: JPY,
        nets,
        onSaved,
        onClose,
      }),
    );

  it("opens on the member owed the most, with the total prefilled", async () => {
    const { result } = await setup();
    expect(result.current.payeeId).toBe("y");
    expect(result.current.view.pair).toBe("Mai pays you");
    expect(result.current.amountInput).toBe("3,000");
  });

  it("saves with the chosen payee and buzzes when it clears the trip", async () => {
    const onClose = jest.fn();
    const onSaved = jest.fn();
    const { result } = await setup(onClose, onSaved);

    await act(async () => result.current.setPayeeId("y"));
    await act(() => result.current.save());

    expect(mockInsertPayment).toHaveBeenCalledWith({
      tripId: "t1",
      fromMemberId: "m",
      toMemberId: "y",
      amount: 3_000,
      method: "cash",
      note: null,
      date: "2026-12-09",
    });
    expect(onSaved).toHaveBeenCalledWith(saved, { cleared: true });
    expect(mockNotification).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalled();
  });

  it("records to another payee and never buzzes when the trip stays open", async () => {
    const { result } = await setup();

    await act(async () => result.current.setPayeeId("t"));
    await act(async () => result.current.setAmountInput("1000"));
    await act(() => result.current.save());

    expect(mockInsertPayment).toHaveBeenCalledWith(
      expect.objectContaining({ toMemberId: "t", amount: 1_000 }),
    );
    expect(mockNotification).not.toHaveBeenCalled();
  });
});
