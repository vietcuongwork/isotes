import type { BarcodeScanningResult } from "expo-camera";

export type ScanResult = { kind: "found"; text: string } | { kind: "none" };

// Several codes: the first one the scan returns (spec rule)
export function toScanResult(results: BarcodeScanningResult[]): ScanResult {
  const text = results[0]?.data;
  return text ? { kind: "found", text } : { kind: "none" };
}
