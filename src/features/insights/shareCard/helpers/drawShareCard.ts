import { colors } from "@/themes/color";
import {
  FontWeight,
  ImageFormat,
  Skia,
  type SkImage,
  type SkTypefaceFontProvider,
} from "@shopify/react-native-skia";

// Card size in points (the boards) and the export scale: 360 × 450 at 3× is 1080 × 1350
const CARD_WIDTH = 360;
const CARD_HEIGHT = 450;
const SCALE = 3;
const PADDING = 20;
const HEADER_TEXT_TOP = 8;
const HEADER_TEXT_WIDTH = 212;
const RAVEN_BOX = 96;
const RAVEN_X = 244;

export type SharePose = "happy" | "sleeping";

export interface DrawShareCardModel {
  title: string;
  pose: SharePose;
}

interface DrawShareCardArgs {
  fonts: SkTypefaceFontProvider;
  ravens: Record<SharePose, SkImage>;
  model: DrawShareCardModel;
}

export function drawShareCard(args: DrawShareCardArgs): Uint8Array {
  const { fonts, ravens, model } = args;

  const surface = Skia.Surface.MakeOffscreen(
    CARD_WIDTH * SCALE,
    CARD_HEIGHT * SCALE,
  );
  if (!surface) throw new Error("drawShareCard: MakeOffscreen returned null");

  const canvas = surface.getCanvas();
  canvas.scale(SCALE, SCALE);
  canvas.clear(Skia.Color(colors.card));

  // Title: Fraunces 500, 28/32, letter-spacing -0.5, one line with an ellipsis
  const title = Skia.ParagraphBuilder.Make(
    { maxLines: 1, ellipsis: "…" },
    fonts,
  )
    .pushStyle({
      color: Skia.Color(colors.ink[900]),
      fontFamilies: ["Fraunces-Medium"],
      fontSize: 28,
      fontStyle: { weight: FontWeight.Medium },
      heightMultiplier: 32 / 28,
      halfLeading: true,
      letterSpacing: -0.5,
    })
    .addText(model.title)
    .pop()
    .build();
  title.layout(HEADER_TEXT_WIDTH);
  title.paint(canvas, PADDING, PADDING + HEADER_TEXT_TOP);

  // Raven fitted into its 96 box by its own aspect ratio, centred
  const raven = ravens[model.pose];
  const ratio = raven.width() / raven.height();
  const fitWidth = ratio >= 1 ? RAVEN_BOX : RAVEN_BOX * ratio;
  const fitHeight = ratio >= 1 ? RAVEN_BOX / ratio : RAVEN_BOX;
  canvas.drawImageRect(
    raven,
    Skia.XYWHRect(0, 0, raven.width(), raven.height()),
    Skia.XYWHRect(
      RAVEN_X + (RAVEN_BOX - fitWidth) / 2,
      PADDING + (RAVEN_BOX - fitHeight) / 2,
      fitWidth,
      fitHeight,
    ),
    Skia.Paint(),
  );

  surface.flush();
  const bytes = surface.makeImageSnapshot().encodeToBytes(ImageFormat.PNG);
  if (!bytes || bytes.length === 0) {
    throw new Error("drawShareCard: encodeToBytes returned no bytes");
  }
  return bytes;
}
