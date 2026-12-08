import { Text, View } from "react-native";

interface InsightsHeaderProps {
  subtitle: string;
}

export default function InsightsHeader(props: InsightsHeaderProps) {
  const { subtitle } = props;

  return (
    <View className="gap-space-1">
      <Text accessibilityRole="header" className="text-ink-900 text-display">
        Where it <Text className="text-ink-400">went</Text>
      </Text>
      <Text className="text-ink-500 text-caption">{subtitle}</Text>
    </View>
  );
}
