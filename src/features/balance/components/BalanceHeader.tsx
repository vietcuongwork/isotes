import { NetChip } from "@/features/balance/helpers/getBalanceView";
import { tabularNums } from "@/themes/typography";
import { cn } from "@/utils/cn";
import { Text, View } from "react-native";

interface BalanceHeaderProps {
  tripName: string;
  subtitle: string;
  chip: NetChip | null;
}

export default function BalanceHeader(props: BalanceHeaderProps) {
  const { tripName, subtitle, chip } = props;

  return (
    <View className="gap-space-6">
      {/* Title and total line */}
      <View className="gap-space-1">
        <Text className="text-ink-900 text-display">
          {tripName} <Text className="text-ink-400">balance</Text>
        </Text>
        <Text className="text-ink-500 text-caption">{subtitle}</Text>
      </View>

      {chip && (
        // NOTE - no token for the chip's 28 height, falling back to h-[28px]
        <View
          className={cn(
            "h-[28px] items-center justify-center self-start rounded-pill px-space-3",
            chip.tone === "get" ? "bg-get-100" : "bg-owe-100",
          )}
        >
          <Text
            className={cn(
              "text-label",
              chip.tone === "get" ? "text-get-600" : "text-owe-600",
            )}
            style={tabularNums}
          >
            {chip.text}
          </Text>
        </View>
      )}
    </View>
  );
}
