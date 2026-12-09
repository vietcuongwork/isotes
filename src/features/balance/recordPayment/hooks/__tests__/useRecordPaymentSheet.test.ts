import { act, renderHook } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";
import { insertPayment } from "@/db/payments";
import { TransferRow } from "@/features/balance/helpers/getBalanceView";
import useRecordPaymentSheet from "@/features/balance/recordPayment/hooks/useRecordPaymentSheet";
import { Currency } from "@/types/TCreateTrip";
import { Member } from "@/types/TExpense";
import { TPayment } from "@/types/TPayment";

jest.mock("@/db/payments", () => ({ insertPayment: jest.fn() }));
// flash-calendar pulls flash-list ESM, which Jest doesn't transform
jest.mock("@marceloterreiro/flash-calendar", () => ({
  toDateId: () => "2026-12-09",
}));
jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: "success" },
}));
const mockInsertPayment = jest.mocked(insertPayment);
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
        transfer: tomPaysYou,
        tripId: "t1",
        currency: JPY,
        nets: lastNets,
        onSaved,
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
        transfer: tomPaysYou,
        tripId: "t1",
        currency: JPY,
        nets: lastNets,
        onSaved,
      }),
    );

    await act(async () => result.current.setAmountInput(""));
    expect(result.current.view.canSave).toBe(false);
    await act(() => result.current.save());

    expect(mockInsertPayment).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("buzzes once with Success on the save that clears the trip", async () => {
    const onSaved = jest.fn();
    const { result } = await renderHook(() =>
      useRecordPaymentSheet({
        transfer: tomPaysYou,
        tripId: "t1",
        currency: JPY,
        nets: lastNets,
        onSaved,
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
        transfer: tomPaysYou,
        tripId: "t1",
        currency: JPY,
        nets: lastNets,
        onSaved,
      }),
    );

    await act(async () => result.current.setAmountInput("5000"));
    await act(() => result.current.save());

    expect(mockNotification).not.toHaveBeenCalled();
    expect(onSaved).toHaveBeenCalledWith(saved, { cleared: false });
  });
});
