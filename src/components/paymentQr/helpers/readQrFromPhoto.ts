import { scanFromURLAsync } from "expo-camera";
import * as ImagePicker from "expo-image-picker";

import {
  ScanResult,
  toScanResult,
} from "@/components/paymentQr/helpers/scanResult";

export type PhotoQrResult = { kind: "cancelled" } | ScanResult;

export async function readQrFromPhoto(): Promise<PhotoQrResult> {
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
  });
  if (picked.canceled) return { kind: "cancelled" };
  try {
    return toScanResult(await scanFromURLAsync(picked.assets[0].uri, ["qr"]));
  } catch {
    return { kind: "none" }; // an unreadable file reads as no QR (spec edge case)
  }
}
