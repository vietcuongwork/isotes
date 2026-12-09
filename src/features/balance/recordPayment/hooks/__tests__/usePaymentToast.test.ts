import { act, renderHook } from "@testing-library/react-native";
import { deletePayment } from "@/db/payments";
import usePaymentToast from "@/features/balance/recordPayment/hooks/usePaymentToast";
import { TPayment } from "@/types/TPayment";

jest.mock("@/db/payments", () => ({ deletePayment: jest.fn() }));
const mockDeletePayment = jest.mocked(deletePayment);

const payment: TPayment = {
  id: "p1",
  tripId: "t1",
  fromMemberId: "t",
  toMemberId: "y",
  amount: 9200,
  method: "cash",
  note: null,
  date: "2026-12-09",
  createdAt: 0,
};

beforeEach(() => {
  jest.useFakeTimers();
  mockDeletePayment.mockReset();
  mockDeletePayment.mockResolvedValue({ kind: "deleted" });
});
afterEach(() => {
  jest.useRealTimers();
});

describe("usePaymentToast", () => {
  it("shows the message, then clears after 5 seconds", async () => {
    const { result } = await renderHook(() => usePaymentToast());
    await act(async () => result.current.show(payment, "Tom paid you ¥9,200"));
    expect(result.current.toast?.message).toBe("Tom paid you ¥9,200");
    await act(async () => jest.advanceTimersByTime(4999));
    expect(result.current.toast).not.toBeNull();
    await act(async () => jest.advanceTimersByTime(1));
    expect(result.current.toast).toBeNull();
  });

  it("deletes the payment once on Undo and hides the toast", async () => {
    const { result } = await renderHook(() => usePaymentToast());
    await act(async () => result.current.show(payment, "Tom paid you ¥9,200"));
    await act(async () => result.current.undo());
    expect(mockDeletePayment).toHaveBeenCalledTimes(1);
    expect(mockDeletePayment).toHaveBeenCalledWith("p1");
    expect(result.current.toast).toBeNull();
  });

  it("does nothing on a second Undo tap before the next render", async () => {
    const { result } = await renderHook(() => usePaymentToast());
    await act(async () => result.current.show(payment, "Tom paid you ¥9,200"));
    await act(async () => {
      const { undo } = result.current; // both taps see the same render
      undo();
      undo();
    });
    expect(mockDeletePayment).toHaveBeenCalledTimes(1);
  });

  it("does nothing on Undo after the toast timed out", async () => {
    const { result } = await renderHook(() => usePaymentToast());
    await act(async () => result.current.show(payment, "Tom paid you ¥9,200"));
    await act(async () => jest.advanceTimersByTime(5000));
    await act(async () => result.current.undo());
    expect(mockDeletePayment).not.toHaveBeenCalled();
  });
});
