import { barGeometry } from "@/features/insights/helpers/barGeometry";
import {
  type ShareCardModel,
  type SharePose,
} from "@/features/insights/shareCard/helpers/buildShareCard";
import {
  fitText,
  truncate,
} from "@/features/insights/shareCard/helpers/fitText";
import { colors } from "@/themes/color";
import {
  FontWeight,
  ImageFormat,
  PaintStyle,
  Skia,
  type SkCanvas,
  type SkImage,
  type SkTypefaceFontProvider,
} from "@shopify/react-native-skia";

// Card size in points (the boards) and the export scale: 360 × 450 at 3× is 1080 × 1350
const CARD_WIDTH = 360;
const CARD_HEIGHT = 450;
const SCALE = 3;
const PADDING = 20;
const CONTENT_WIDTH = CARD_WIDTH - PADDING * 2;
const HEADER_TEXT_TOP = 8;
const HEADER_TEXT_WIDTH = 212;
const RAVEN_BOX = 96;
const RAVEN_X = 244;
const COLUMN_WIDTH = 154;
const COLUMN_GAP = 12;
const STATS_Y = 128;
const CHART_Y = 192;
const CHART_HEIGHT = 60;
const BAR_LABEL_Y = 256;
const LISTS_Y = 288;
const ONE_DAY_LISTS_Y = 290;
const HERO_SIZES = [48, 44, 40, 36, 32, 28];
const LABEL_HEIGHT = 16;
const LIST_BAR_GAP = 8;
const LIST_BAR_HEIGHT = 8;
const ROW_HEIGHT = 20;
const DOT = 8;
const DOT_GAP = 8;
const SEGMENT_GAP = 2;

type Family =
  | "Fraunces-Regular"
  | "Fraunces-Medium"
  | "Outfit-Regular"
  | "Outfit-Medium"
  | "Outfit-SemiBold";

interface TextStyleArgs {
  family: Family;
  size: number;
  lineHeight: number;
  color: string;
  weight: FontWeight;
  letterSpacing?: number;
  tabular?: boolean;
}

export interface DrawShareCardArgs {
  fonts: SkTypefaceFontProvider;
  ravens: Record<SharePose, SkImage>;
  model: ShareCardModel;
}

const TITLE: Omit<TextStyleArgs, "color"> = {
  family: "Fraunces-Medium",
  size: 28,
  lineHeight: 32,
  weight: FontWeight.Medium,
  letterSpacing: -0.5,
};

function fillPaint(color: string) {
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  return paint;
}

function strokePaint(color: string, width: number) {
  const paint = fillPaint(color);
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeWidth(width);
  return paint;
}

// A paragraph that sits on one line, cut with an ellipsis past `width`
function makeParagraph(
  fonts: SkTypefaceFontProvider,
  text: string,
  style: TextStyleArgs,
  width: number,
) {
  const paragraph = Skia.ParagraphBuilder.Make(
    { maxLines: 1, ellipsis: "…" },
    fonts,
  )
    .pushStyle({
      color: Skia.Color(style.color),
      fontFamilies: [style.family],
      fontSize: style.size,
      fontStyle: { weight: style.weight },
      heightMultiplier: style.lineHeight / style.size,
      halfLeading: true,
      letterSpacing: style.letterSpacing ?? 0,
      fontFeatures: style.tabular ? [{ name: "tnum", value: 1 }] : [],
    })
    .addText(text)
    .pop()
    .build();
  paragraph.layout(width);
  return paragraph;
}

// The natural width of a text on one line, for truncating and right-aligning
function measureText(
  fonts: SkTypefaceFontProvider,
  text: string,
  style: TextStyleArgs,
): number {
  return makeParagraph(fonts, text, style, 10000).getLongestLine();
}

function drawHeader(
  canvas: SkCanvas,
  fonts: SkTypefaceFontProvider,
  ravens: Record<SharePose, SkImage>,
  model: ShareCardModel,
) {
  const titleStyle = { ...TITLE, color: colors.ink[900] };
  const title = truncate({
    text: model.title,
    maxWidth: HEADER_TEXT_WIDTH,
    size: TITLE.size,
    measure: (text) => measureText(fonts, text, titleStyle),
  });
  const top = PADDING + HEADER_TEXT_TOP;
  makeParagraph(fonts, title, titleStyle, HEADER_TEXT_WIDTH).paint(
    canvas,
    PADDING,
    top,
  );
  makeParagraph(
    fonts,
    model.caption,
    {
      family: "Outfit-Regular",
      size: 13,
      lineHeight: 20,
      color: colors.ink[500],
      weight: FontWeight.Normal,
    },
    HEADER_TEXT_WIDTH,
  ).paint(canvas, PADDING, top + TITLE.lineHeight + 4);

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
}

// "SPENT": Outfit 600, 11/16, 0.08 em tracking, uppercase, ink-500
function drawLabel(
  canvas: SkCanvas,
  fonts: SkTypefaceFontProvider,
  text: string,
  x: number,
  y: number,
) {
  makeParagraph(
    fonts,
    text.toUpperCase(),
    {
      family: "Outfit-SemiBold",
      size: 11,
      lineHeight: 16,
      color: colors.ink[500],
      weight: FontWeight.SemiBold,
      letterSpacing: 11 * 0.08,
    },
    COLUMN_WIDTH,
  ).paint(canvas, x, y);
}

function drawStats(
  canvas: SkCanvas,
  fonts: SkTypefaceFontProvider,
  stats: NonNullable<ShareCardModel["stats"]>,
) {
  const columns = [
    { label: "Spent", value: stats.spent, x: PADDING },
    {
      label: "Per day",
      value: stats.perDay,
      x: PADDING + COLUMN_WIDTH + COLUMN_GAP,
    },
  ];
  for (const column of columns) {
    drawLabel(canvas, fonts, column.label, column.x, STATS_Y);
    makeParagraph(
      fonts,
      column.value,
      { ...TITLE, color: colors.ink[900], tabular: true },
      COLUMN_WIDTH,
    ).paint(canvas, column.x, STATS_Y + LABEL_HEIGHT + 4);
  }
}

// One-day hero: label, the amount shrunk to fit the content width, the count
function drawHero(
  canvas: SkCanvas,
  fonts: SkTypefaceFontProvider,
  hero: NonNullable<ShareCardModel["hero"]>,
) {
  drawLabel(canvas, fonts, hero.label, PADDING, STATS_Y);
  const style = (size: number): TextStyleArgs => ({
    family: "Fraunces-Regular",
    size,
    lineHeight: size + 4,
    color: colors.ink[900],
    weight: FontWeight.Normal,
    letterSpacing: -1,
    tabular: true,
  });
  const size = fitText({
    text: hero.amountText,
    maxWidth: CONTENT_WIDTH,
    sizes: HERO_SIZES,
    measure: (text, fontSize) => measureText(fonts, text, style(fontSize)),
  });
  const amountY = STATS_Y + LABEL_HEIGHT + 4;
  makeParagraph(fonts, hero.amountText, style(size), CONTENT_WIDTH).paint(
    canvas,
    PADDING,
    amountY,
  );
  makeParagraph(
    fonts,
    hero.countText,
    {
      family: "Outfit-Regular",
      size: 13,
      lineHeight: 20,
      color: colors.ink[500],
      weight: FontWeight.Normal,
    },
    CONTENT_WIDTH,
  ).paint(canvas, PADDING, amountY + size + 4 + 4);
}

function drawBars(
  canvas: SkCanvas,
  fonts: SkTypefaceFontProvider,
  model: ShareCardModel,
) {
  const count = model.bars.length;
  const barWidth = (CONTENT_WIDTH - model.gap * (count - 1)) / count;
  const bottom = CHART_Y + CHART_HEIGHT;
  model.bars.forEach((bar, index) => {
    const { height, topRadius, bottomRadius } = barGeometry({
      ratio: bar.ratio,
      chartHeight: CHART_HEIGHT,
    });
    if (height <= 0) return;
    canvas.drawRRect(
      {
        rect: Skia.XYWHRect(
          PADDING + index * (barWidth + model.gap),
          bottom - height,
          barWidth,
          height,
        ),
        topLeft: { x: topRadius, y: topRadius },
        topRight: { x: topRadius, y: topRadius },
        bottomRight: { x: bottomRadius, y: bottomRadius },
        bottomLeft: { x: bottomRadius, y: bottomRadius },
      },
      fillPaint(bar.marked ? colors.ink[900] : colors.ink[200]),
    );
  });

  // The average line: 2 pt, dashed, ink-500
  const averageY = bottom - CHART_HEIGHT * model.avgRatio;
  const line = strokePaint(colors.ink[500], 2);
  line.setPathEffect(Skia.PathEffect.MakeDash([4, 4], 0));
  const path = Skia.PathBuilder.Make()
    .moveTo(PADDING, averageY)
    .lineTo(PADDING + CONTENT_WIDTH, averageY)
    .build();
  canvas.drawPath(path, line);

  const labelStyle: TextStyleArgs = {
    family: "Outfit-Regular",
    size: 13,
    lineHeight: 20,
    color: colors.ink[500],
    weight: FontWeight.Normal,
  };
  makeParagraph(fonts, model.firstLabel, labelStyle, COLUMN_WIDTH).paint(
    canvas,
    PADDING,
    BAR_LABEL_Y,
  );
  const lastWidth = measureText(fonts, model.lastLabel, labelStyle);
  makeParagraph(fonts, model.lastLabel, labelStyle, COLUMN_WIDTH).paint(
    canvas,
    PADDING + CONTENT_WIDTH - lastWidth,
    BAR_LABEL_Y,
  );
}

interface ListRow {
  name: string;
  valueText: string;
  valueColor: string;
  valueFamily: Family;
  valueWeight: FontWeight;
  dot: string;
  ring: boolean;
}

function drawRow(
  canvas: SkCanvas,
  fonts: SkTypefaceFontProvider,
  row: ListRow,
  x: number,
  y: number,
) {
  const centerY = y + ROW_HEIGHT / 2;
  canvas.drawCircle(x + DOT / 2, centerY, DOT / 2, fillPaint(row.dot));
  // The ring sits inside the dot's edge: 1 pt wide, so its radius is 3.5
  if (row.ring) {
    canvas.drawCircle(
      x + DOT / 2,
      centerY,
      DOT / 2 - 0.5,
      strokePaint(colors.ink[200], 1),
    );
  }

  const valueStyle: TextStyleArgs = {
    family: row.valueFamily,
    size: 13,
    lineHeight: 20,
    color: row.valueColor,
    weight: row.valueWeight,
    tabular: true,
  };
  const valueWidth = measureText(fonts, row.valueText, valueStyle);
  makeParagraph(fonts, row.valueText, valueStyle, valueWidth + 1).paint(
    canvas,
    x + COLUMN_WIDTH - valueWidth,
    y,
  );

  const nameX = x + DOT + DOT_GAP;
  makeParagraph(
    fonts,
    row.name,
    {
      family: "Outfit-Regular",
      size: 13,
      lineHeight: 20,
      color: colors.ink[900],
      weight: FontWeight.Normal,
    },
    Math.max(0, x + COLUMN_WIDTH - valueWidth - DOT_GAP - nameX),
  ).paint(canvas, nameX, y);
}

function drawActivities(
  canvas: SkCanvas,
  fonts: SkTypefaceFontProvider,
  activities: ShareCardModel["activities"],
  x: number,
  y: number,
) {
  drawLabel(canvas, fonts, "By activity", x, y);
  const barY = y + LABEL_HEIGHT + LIST_BAR_GAP;
  const segments = [
    ...activities.rows.map((row) => ({
      percent: row.percent,
      color: colors.ink[row.fill],
    })),
    ...(activities.more
      ? [{ percent: activities.more.percent, color: colors.ink[100] }]
      : []),
  ];
  const room = COLUMN_WIDTH - SEGMENT_GAP * (segments.length - 1);
  let left = x;
  for (const segment of segments) {
    const width = (room * segment.percent) / 100;
    const radius = Math.min(LIST_BAR_HEIGHT / 2, width / 2);
    canvas.drawRRect(
      Skia.RRectXY(
        Skia.XYWHRect(left, barY, width, LIST_BAR_HEIGHT),
        radius,
        radius,
      ),
      fillPaint(segment.color),
    );
    left += width + SEGMENT_GAP;
  }

  const rows: ListRow[] = activities.rows.map((row) => ({
    name: row.name,
    valueText: `${row.percent}%`,
    valueColor: colors.ink[500],
    valueFamily: "Outfit-Regular",
    valueWeight: FontWeight.Normal,
    dot: colors.ink[row.fill],
    ring: true,
  }));
  if (activities.more) {
    rows.push({
      name: `${activities.more.count} more`,
      valueText: `${activities.more.percent}%`,
      valueColor: colors.ink[500],
      valueFamily: "Outfit-Regular",
      valueWeight: FontWeight.Normal,
      dot: colors.ink[100],
      ring: true,
    });
  }
  const rowsY = barY + LIST_BAR_HEIGHT + LIST_BAR_GAP;
  rows.forEach((row, index) =>
    drawRow(canvas, fonts, row, x, rowsY + index * ROW_HEIGHT),
  );
}

function drawPeople(
  canvas: SkCanvas,
  fonts: SkTypefaceFontProvider,
  people: ShareCardModel["people"],
  x: number,
  y: number,
) {
  drawLabel(canvas, fonts, "Who it was for", x, y);
  const rowsY =
    y + LABEL_HEIGHT + LIST_BAR_GAP + LIST_BAR_HEIGHT + LIST_BAR_GAP;
  const rows: ListRow[] = people.rows.map((row) => ({
    name: row.name,
    valueText: row.amountText,
    valueColor: colors.ink[900],
    valueFamily: "Outfit-Medium",
    valueWeight: FontWeight.Medium,
    dot: row.color,
    ring: false,
  }));
  if (people.more) {
    rows.push({
      name: `${people.more.count} more`,
      valueText: people.more.amountText,
      valueColor: colors.ink[900],
      valueFamily: "Outfit-Medium",
      valueWeight: FontWeight.Medium,
      dot: colors.ink[100],
      ring: true,
    });
  }
  rows.forEach((row, index) =>
    drawRow(canvas, fonts, row, x, rowsY + index * ROW_HEIGHT),
  );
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

  drawHeader(canvas, fonts, ravens, model);
  let listsY = ONE_DAY_LISTS_Y;
  if (model.layout === "oneDay" && model.hero) {
    drawHero(canvas, fonts, model.hero);
  } else if (model.stats) {
    drawStats(canvas, fonts, model.stats);
    drawBars(canvas, fonts, model);
    listsY = LISTS_Y;
  } else {
    throw new Error("drawShareCard: the model has neither stats nor a hero");
  }
  drawActivities(canvas, fonts, model.activities, PADDING, listsY);
  drawPeople(
    canvas,
    fonts,
    model.people,
    PADDING + COLUMN_WIDTH + COLUMN_GAP,
    listsY,
  );

  surface.flush();
  const bytes = surface.makeImageSnapshot().encodeToBytes(ImageFormat.PNG);
  if (!bytes || bytes.length === 0) {
    throw new Error("drawShareCard: encodeToBytes returned no bytes");
  }
  return bytes;
}
