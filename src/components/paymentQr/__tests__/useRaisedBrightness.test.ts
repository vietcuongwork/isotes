import { act, renderHook } from "@testing-library/react-native";
import * as Brightness from "expo-brightness";
import { AppState, AppStateStatus } from "react-native";

import useRaisedBrightness from "@/components/paymentQr/useRaisedBrightness";

jest.mock("expo-brightness", () => ({
  getBrightnessAsync: jest.fn(),
  setBrightnessAsync: jest.fn(),
}));
const mockGet = jest.mocked(Brightness.getBrightnessAsync);
const mockSet = jest.mocked(Brightness.setBrightnessAsync);

let changeAppState: (state: AppStateStatus) => void;
const mockRemove = jest.fn();

beforeEach(() => {
  mockGet.mockReset().mockResolvedValue(0.4);
  mockSet.mockReset().mockResolvedValue(undefined);
  mockRemove.mockReset();
  jest
    .spyOn(AppState, "addEventListener")
    .mockImplementation((_type, handler) => {
      changeAppState = handler;
      return { remove: mockRemove };
    });
});
afterEach(() => {
  jest.restoreAllMocks();
});

const mount = async () => {
  const hook = await renderHook(() => useRaisedBrightness());
  await act(async () => {}); // let the level read resolve
  return hook;
};

describe("useRaisedBrightness", () => {
  it("raises to full on mount", async () => {
    await mount();

    expect(mockSet.mock.calls).toEqual([[1]]);
  });

  it("puts the old level back on unmount", async () => {
    const { unmount } = await mount();
    mockSet.mockClear();

    await unmount();

    expect(mockSet.mock.calls).toEqual([[0.4]]);
    expect(mockRemove).toHaveBeenCalled();
  });

  it("restores on background and raises again on return", async () => {
    await mount();
    mockSet.mockClear();

    await act(async () => changeAppState("background"));
    expect(mockSet.mock.calls).toEqual([[0.4]]);

    await act(async () => changeAppState("active"));
    expect(mockSet.mock.calls).toEqual([[0.4], [1]]);
  });

  it("sets nothing when unmounted before the level is read", async () => {
    let resolve: (level: number) => void = () => {};
    mockGet.mockReturnValue(new Promise<number>((done) => (resolve = done)));
    const { unmount } = await renderHook(() => useRaisedBrightness());

    await unmount();
    await act(async () => resolve(0.4));

    expect(mockSet).not.toHaveBeenCalled();
  });

  it("waits for the app to return when it goes to the background before the level is read", async () => {
    let resolve: (level: number) => void = () => {};
    mockGet.mockReturnValue(new Promise<number>((done) => (resolve = done)));
    await renderHook(() => useRaisedBrightness());

    await act(async () => changeAppState("background"));
    await act(async () => resolve(0.4));
    expect(mockSet).not.toHaveBeenCalled();

    await act(async () => changeAppState("active"));
    expect(mockSet.mock.calls).toEqual([[1]]);
  });
});
