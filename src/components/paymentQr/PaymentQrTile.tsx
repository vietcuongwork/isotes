import { ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { qrCopy } from "@/components/paymentQr/helpers/qrCopy";
import PaymentQrCode from "@/components/paymentQr/PaymentQrCode";
import { colors } from "@/themes/color";
import { Member } from "@/types/TExpense";
import { cn } from "@/utils/cn";

interface PaymentQrTileProps {
  // "link" sits in a Balance row; "card" is the Person screen's
  variant: "link" | "card";
  member: Member;
  text: string;
  onPress: () => void;
}

const VARIANT_CLASS: Record<PaymentQrTileProps["variant"], string> = {
  link: "rounded-md bg-ink-50 p-space-2 pr-space-3",
  card: "rounded-lg bg-card px-space-4 py-space-3 shadow-card",
};

export default function PaymentQrTile(props: PaymentQrTileProps) {
  const { variant, member, text, onPress } = props;
  const copy = qrCopy(member);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={copy.tileLabel}
      onPress={onPress}
      className={cn(
        "flex-row items-center gap-space-3",
        VARIANT_CLASS[variant],
      )}
    >
      {/* Thumbnail */}
      {/* NOTE - no token for the QR's white ground, falling back to numberPad.key */}
      <View className="h-space-12 w-space-12 items-center justify-center rounded-sm bg-numberPad-key">
        <PaymentQrCode text={text} size={40} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-ink-900 text-body">Payment QR</Text>
        <Text className="text-ink-500 text-caption">{copy.tileSub}</Text>
      </View>
      <ChevronRight size={20} color={colors.ink[500]} />
    </Pressable>
  );
}
