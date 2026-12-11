import { Canvas, Group, Path, Skia } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { PixelRatio, View } from "react-native";

import { qrGrid } from "@/components/paymentQr/helpers/qrGrid";
import { qrSquares } from "@/components/paymentQr/helpers/qrSquares";
import { colors } from "@/themes/color";

// The app's first on-screen Skia canvas: one path, one rect per dark module
export default function PaymentQrCode(props: { text: string; size: number }) {
  const { text, size } = props;
  const { path, scale } = useMemo(() => {
    const grid = qrGrid(text);
    // Laid out in device pixels: whole points gave a real payment code side 0
    // in the 40pt thumbnail. A grid denser than that keeps side 1 and shrinks
    const pixels = Math.max(size * PixelRatio.get(), grid.length);
    const builder = Skia.PathBuilder.Make();
    for (const s of qrSquares({ grid, size: pixels })) {
      builder.addRect(Skia.XYWHRect(s.x, s.y, s.side, s.side));
    }
    return { path: builder.build(), scale: size / pixels };
  }, [text, size]);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="QR code"
      style={{ width: size, height: size }}
    >
      <Canvas style={{ width: size, height: size }}>
        <Group transform={[{ scale }]}>
          <Path path={path} color={colors.ink[900]} />
        </Group>
      </Canvas>
    </View>
  );
}
