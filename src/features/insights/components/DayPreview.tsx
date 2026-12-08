import { DayPreviewData } from "@/features/insights/helpers/buildDayPreview";
import { tabularNums } from "@/themes/typography";
import { Text, useWindowDimensions, View } from "react-native";

interface DayPreviewProps {
  preview: DayPreviewData;
}

// The day's preview above the bar's context menu
export default function DayPreview(props: DayPreviewProps) {
  const { preview } = props;
  const { width } = useWindowDimensions();

  return (
    // NOTE - no token for the preview width: window − 2 × space-5 (20), 350 on the 390 board
    <View
      style={{ width: width - 40 }}
      className="gap-space-1 bg-card p-space-4"
    >
      <Text className="text-ink-900 text-heading">{preview.title}</Text>
      <Text style={tabularNums} className="text-ink-500 text-caption">
        {preview.summary}
      </Text>
    </View>
  );
}
