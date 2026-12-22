import { DayPreviewData } from "@/features/insights/helpers/buildDayPreview";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { Text, useWindowDimensions, View } from "react-native";

interface DayPreviewProps {
  preview: DayPreviewData;
}

export default function DayPreview(props: DayPreviewProps) {
  const { preview } = props;
  const { width } = useWindowDimensions();

  return (
    <View
      style={{ width: width - 40 }}
      className="gap-space-1 bg-card p-space-4"
    >
      <Text className="text-ink-900 text-heading">{preview.title}</Text>
      <Text style={tabularNums} className="text-ink-500 text-caption">
        {preview.summary}
      </Text>
      <View className="mt-space-2">
        {preview.rows.map((row) => (
          <View
            key={row.id}
            className="h-[52px] flex-row items-center gap-space-3 border-t border-ink-100"
          >
            <View className="h-space-8 w-space-8 items-center justify-center rounded-sm bg-ink-100">
              <row.activity.Icon size={20} color={colors.ink[900]} />
            </View>
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} className="text-ink-900 text-label">
                {row.title}
              </Text>
              <Text numberOfLines={1} className="text-ink-500 text-caption">
                {row.meta}
              </Text>
            </View>
            <Text style={tabularNums} className="text-ink-900 text-amount">
              {row.amountText}
            </Text>
          </View>
        ))}
        {preview.moreCount > 0 && (
          <Text className="border-t border-ink-100 py-space-3 text-ink-500 text-caption">
            +{preview.moreCount} more
          </Text>
        )}
      </View>
    </View>
  );
}
