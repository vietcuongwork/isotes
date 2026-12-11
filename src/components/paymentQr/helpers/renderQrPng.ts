import { ImageFormat, Skia } from "@shopify/react-native-skia";

import { qrGrid } from "@/components/paymentQr/helpers/qrGrid";
import { qrSquares } from "@/components/paymentQr/helpers/qrSquares";
import { colors } from "@/themes/color";

const PNG_SIZE = 1024;
// Blank modules around the code, which scanners need on an image of its own
const QUIET_MODULES = 4;

export function renderQrPng(text: string): Uint8Array {
  const surface = Skia.Surface.MakeOffscreen(PNG_SIZE, PNG_SIZE);
  if (!surface) throw new Error("renderQrPng: MakeOffscreen returned null");

  const canvas = surface.getCanvas();
  // NOTE - no token for the QR's white ground, falling back to numberPad.key
  canvas.clear(Skia.Color(colors.numberPad.key));
  const paint = Skia.Paint();
  paint.setColor(Skia.Color(colors.ink[900]));
  const squares = qrSquares({
    grid: qrGrid(text),
    size: PNG_SIZE,
    quiet: QUIET_MODULES,
  });
  for (const s of squares) {
    canvas.drawRect(Skia.XYWHRect(s.x, s.y, s.side, s.side), paint);
  }

  surface.flush();
  const bytes = surface.makeImageSnapshot().encodeToBytes(ImageFormat.PNG);
  if (!bytes || bytes.length === 0) {
    throw new Error("renderQrPng: encodeToBytes returned no bytes");
  }
  return bytes;
}
