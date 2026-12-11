import type { BarcodeScanningResult } from "expo-camera";

import { toScanResult } from "../scanResult";

// toScanResult reads `data` only
function scanned(data: string) {
  return { type: "qr", data } as BarcodeScanningResult;
}

describe("toScanResult", () => {
  it("maps no result to none", () => {
    expect(toScanResult([])).toEqual({ kind: "none" });
  });

  it("maps one result to its text", () => {
    expect(toScanResult([scanned("a")])).toEqual({ kind: "found", text: "a" });
  });

  it("takes the first of several", () => {
    expect(toScanResult([scanned("a"), scanned("b")])).toEqual({
      kind: "found",
      text: "a",
    });
  });

  it("counts an empty text as none", () => {
    expect(toScanResult([scanned("")])).toEqual({ kind: "none" });
  });
});
