import { cn } from "@/utils/cn";
import { Text, View } from "react-native";

interface CurrencyTileProps {
  code: string;
  selected?: boolean;
}

export default function CurrencyTile(props: CurrencyTileProps) {
  const { code, selected = false } = props;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn(
        "h-[40px] w-[48px] items-center justify-center rounded-sm",
        selected ? "bg-shine-100" : "bg-ink-100",
      )}
    >
      <Text
        className={cn(
          "text-label",
          selected ? "text-shine-700" : "text-ink-900",
        )}
      >
        {code}
      </Text>
    </View>
  );
}
