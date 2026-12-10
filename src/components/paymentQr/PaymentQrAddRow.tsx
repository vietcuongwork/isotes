import { ChevronRight, QrCode } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { qrCopy } from "@/components/paymentQr/helpers/qrCopy";
import { colors } from "@/themes/color";
import { Member } from "@/types/TExpense";

interface PaymentQrAddRowProps {
  // "link" sits in a Balance row; "card" is the Person screen's
  variant: "link" | "card";
  member: Member;
  onPress: () => void;
}

export default function PaymentQrAddRow(props: PaymentQrAddRowProps) {
  const { variant, member, onPress } = props;
  const { addSub } = qrCopy(member);
  const label = `Add payment QR, ${addSub}`;

  if (variant === "link") {
    return (
      // NOTE - no token for the 44pt touch target, falling back to min-h-[44px]
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        className="min-h-[44px] flex-row items-center gap-space-2 self-start"
      >
        <QrCode size={20} color={colors.ink[700]} />
        <View>
          <Text className="text-ink-700 text-label">Add payment QR</Text>
          <Text className="text-ink-500 text-caption">{addSub}</Text>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="flex-row items-center gap-space-3 rounded-lg bg-card px-space-4 py-space-3 shadow-card"
    >
      <View className="h-space-10 w-space-10 items-center justify-center rounded-pill bg-ink-100">
        <QrCode size={20} color={colors.ink[700]} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-ink-900 text-body">Add payment QR</Text>
        <Text className="text-ink-500 text-caption">{addSub}</Text>
      </View>
      <ChevronRight size={20} color={colors.ink[500]} />
    </Pressable>
  );
}
