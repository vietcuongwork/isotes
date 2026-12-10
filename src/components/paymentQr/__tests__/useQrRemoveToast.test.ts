import { act, renderHook } from "@testing-library/react-native";
import useQrRemoveToast from "@/components/paymentQr/useQrRemoveToast";
import { setMemberPaymentQr } from "@/db/members";

jest.mock("@/db/members", () => ({ setMemberPaymentQr: jest.fn() }));
const mockSetMemberPaymentQr = jest.mocked(setMemberPaymentQr);

const removed = {
  memberId: "l",
  text: "linh-qr",
  message: "Removed Linh's QR",
};

beforeEach(() => {
  jest.useFakeTimers();
  mockSetMemberPaymentQr.mockReset();
  mockSetMemberPaymentQr.mockResolvedValue({ kind: "updated" });
});
afterEach(() => {
  jest.useRealTimers();
});

describe("useQrRemoveToast", () => {
  it("shows the message, then clears after 5 seconds", async () => {
    const { result } = await renderHook(() => useQrRemoveToast());
    await act(async () => result.current.show(removed));
    expect(result.current.toast?.message).toBe("Removed Linh's QR");
    await act(async () => jest.advanceTimersByTime(4999));
    expect(result.current.toast).not.toBeNull();
    await act(async () => jest.advanceTimersByTime(1));
    expect(result.current.toast).toBeNull();
    expect(mockSetMemberPaymentQr).not.toHaveBeenCalled();
  });

  it("writes the old text back once, however often Undo is tapped", async () => {
    const { result } = await renderHook(() => useQrRemoveToast());
    await act(async () => result.current.show(removed));
    await act(async () => {
      const { undo } = result.current; // both taps see the same render
      undo();
      undo();
    });
    expect(mockSetMemberPaymentQr).toHaveBeenCalledTimes(1);
    expect(mockSetMemberPaymentQr).toHaveBeenCalledWith({
      id: "l",
      text: "linh-qr",
    });
    expect(result.current.toast).toBeNull();
  });

  it("restarts the 5 seconds on a new removal", async () => {
    const { result } = await renderHook(() => useQrRemoveToast());
    await act(async () => result.current.show(removed));
    await act(async () => jest.advanceTimersByTime(3000));
    await act(async () =>
      result.current.show({
        memberId: "m",
        text: "mai-qr",
        message: "Removed Mai's QR",
      }),
    );
    await act(async () => jest.advanceTimersByTime(4999));
    expect(result.current.toast?.message).toBe("Removed Mai's QR");
    await act(async () => jest.advanceTimersByTime(1));
    expect(result.current.toast).toBeNull();
  });
});
