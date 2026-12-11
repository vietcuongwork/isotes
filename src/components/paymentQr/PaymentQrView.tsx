import { Share } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Avatar from "@/components/Avatar";
import { qrCopy } from "@/components/paymentQr/helpers/qrCopy";
import PaymentQrCode from "@/components/paymentQr/PaymentQrCode";
import useRaisedBrightness from "@/components/paymentQr/useRaisedBrightness";
import useShareQr from "@/components/paymentQr/useShareQr";
import {
  BottomSheet,
  BottomSheetScrollView,
} from "@/components/sheet-keyboard";
import { colors } from "@/themes/color";
import { Member } from "@/types/TExpense";
import { getInitial } from "@/utils/utils";

interface PaymentQrViewProps {
  visible: boolean;
  member: Member;
  onReplace: () => void;
  onRemove: () => void;
  onClose: () => void;
  onAfterClose: () => void;
}

// Its own component so the brightness follows the sheet's children: raised
// while the code is on screen, restored when they unmount
function ViewBody(
  props: Pick<PaymentQrViewProps, "member" | "onReplace" | "onRemove">,
) {
  const { member, onReplace, onRemove } = props;
  useRaisedBrightness();
  const share = useShareQr(member);

  return (
    <View className="gap-space-6 px-space-5 pb-space-8">
      <Text className="text-ink-500 text-caption">
        Scan it with a banking app. isotes doesn&apos;t move money.
      </Text>
      {member.paymentQr && (
        // NOTE - no token for the QR's white ground, falling back to numberPad.key
        <View className="self-center rounded-lg border border-ink-200 bg-numberPad-key p-space-4">
          {/* NOTE - no token for the board's 248 code, falling back to size 248 */}
          <PaymentQrCode text={member.paymentQr} size={248} />
        </View>
      )}

      {/* Member strip */}
      <View className="flex-row items-center gap-space-3 rounded-md bg-ink-50 p-space-3">
        <Avatar
          label={getInitial(member.name)}
          color={member.memberColor}
          ringClassName="p-0"
          innerViewClassName="h-space-8 w-space-8"
          textClassName="text-initial-md"
        />
        <Text
          className="min-w-0 flex-1 text-ink-900 text-body"
          numberOfLines={1}
        >
          {member.name}
        </Text>
      </View>

      {/* Actions: the text row sits 8 under the pill, not the body's 24 */}
      <View className="gap-space-2">
        {/* NOTE - no token for the 52pt pill height, falling back to h-[52px] */}
        <Pressable
          accessibilityRole="button"
          onPress={share}
          className="h-[52px] flex-row items-center justify-center gap-space-2 rounded-pill bg-ink-100 px-space-6"
        >
          <Share size={20} color={colors.ink[900]} />
          <Text className="text-ink-900 text-body">Share QR</Text>
        </Pressable>
        <View className="flex-row">
          {/* NOTE - no token for the 44pt touch target, falling back to h-[44px] */}
          <Pressable
            accessibilityRole="button"
            onPress={onReplace}
            className="h-[44px] flex-1 items-center justify-center"
          >
            <Text className="text-ink-700 text-label">Replace QR</Text>
          </Pressable>
          {/* NOTE - no token for the 44pt touch target, falling back to h-[44px] */}
          <Pressable
            accessibilityRole="button"
            onPress={onRemove}
            className="h-[44px] flex-1 items-center justify-center"
          >
            <Text className="text-owe-600 text-label">Remove</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default function PaymentQrView(props: PaymentQrViewProps) {
  const { visible, onClose, onAfterClose, ...body } = props;
  const safeAreaInsets = useSafeAreaInsets();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onAfterClose={onAfterClose}
      title={qrCopy(body.member).title}
      titleSize="title"
      showCloseButton
      closeVariant="done"
      safeAreaInsets={safeAreaInsets}
    >
      <BottomSheetScrollView>
        <ViewBody {...body} />
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
