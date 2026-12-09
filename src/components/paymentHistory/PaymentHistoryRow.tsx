import Avatar from "@/components/Avatar";
import { PaymentRowView } from "@/domain/paymentHistoryView";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { getInitial } from "@/utils/utils";
import { ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface PaymentHistoryRowProps {
  row: PaymentRowView;
  onPress: (row: PaymentRowView) => void;
}

// One payment as an ink-50 tile; a tap opens it in the payment sheet
export default function PaymentHistoryRow(props: PaymentHistoryRowProps) {
  const { row, onPress } = props;
  const { payer } = row;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={row.label}
      onPress={() => onPress(row)}
      className="flex-row items-start gap-space-3 rounded-md bg-ink-50 p-space-3"
    >
      <Avatar
        label={getInitial(payer.name)}
        color={payer.memberColor}
        ringClassName="p-0"
        innerViewClassName="h-space-8 w-space-8"
        textClassName="text-initial-md"
      />
      <View className="min-w-0 flex-1">
        <View className="flex-row items-baseline justify-between gap-space-2">
          <Text
            className="min-w-0 flex-1 text-ink-900 text-body"
            numberOfLines={1}
          >
            {row.title}
          </Text>
          <Text className="text-ink-900 text-amount" style={tabularNums}>
            {row.amount}
          </Text>
        </View>
        <Text className="text-ink-500 text-caption">{row.meta}</Text>
        {row.after && (
          <Text className="text-ink-500 text-caption" style={tabularNums}>
            {row.after}
          </Text>
        )}
      </View>
      <ChevronRight size={20} color={colors.ink[500]} />
    </Pressable>
  );
}
