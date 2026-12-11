import { CircleAlert, Image as ImageIcon } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Avatar from "@/components/Avatar";
import { qrCopy } from "@/components/paymentQr/helpers/qrCopy";
import { ScanResult } from "@/components/paymentQr/helpers/scanResult";
import PaymentQrCode from "@/components/paymentQr/PaymentQrCode";
import PrimaryButton from "@/components/PrimaryButton";
import {
  BottomSheet,
  BottomSheetScrollView,
} from "@/components/sheet-keyboard";
import { colors } from "@/themes/color";
import { Member } from "@/types/TExpense";
import { getInitial } from "@/utils/utils";

interface PaymentQrPreviewSheetProps {
  visible: boolean;
  member: Member;
  result: ScanResult;
  mode: "add" | "replace";
  onSave: () => void;
  onChooseAnother: () => void;
  onClose: () => void;
  onAfterClose: () => void;
}

// The code redrawn from its text, and whose it is: the user's check before saving
function FoundBody(props: {
  member: Member;
  text: string;
  caption: string;
  onSave: () => void;
  onChooseAnother: () => void;
}) {
  const { member, text, caption, onSave, onChooseAnother } = props;

  return (
    <>
      <Text className="text-ink-500 text-caption">{caption}</Text>
      {/* NOTE - no token for the QR's white ground, falling back to numberPad.key */}
      <View className="self-center rounded-lg border border-ink-200 bg-numberPad-key p-space-4">
        {/* NOTE - no token for the board's 216 code, falling back to size 216 */}
        <PaymentQrCode text={text} size={216} />
      </View>

      {/* Member strip */}
      <View className="flex-row items-center gap-space-3 rounded-md bg-ink-50 p-space-3">
        <Avatar
          label={getInitial(member.name)}
          color={member.memberColor}
          ringClassName="p-0"
          innerViewClassName="h-space-8 w-space-8"
          textClassName="text-initial-md"
        />
        <View className="min-w-0 flex-1">
          <Text className="text-ink-900 text-body" numberOfLines={1}>
            {member.name}
          </Text>
          <Text className="text-ink-500 text-caption">
            Read from your photo, drawn again
          </Text>
        </View>
      </View>

      <View className="gap-space-2">
        <PrimaryButton label="Save QR" onPress={onSave} />
        {/* NOTE - no token for the 52pt pill height, falling back to h-[52px] */}
        <Pressable
          accessibilityRole="button"
          onPress={onChooseAnother}
          className="h-[52px] items-center justify-center rounded-pill bg-ink-100 px-space-6"
        >
          <Text className="text-ink-900 text-body">Choose another</Text>
        </Pressable>
      </View>
    </>
  );
}

function NotFoundBody(props: { message: string; onChooseAnother: () => void }) {
  const { message, onChooseAnother } = props;

  return (
    <>
      {/* Photo placeholder */}
      {/* NOTE - no token for the board's 216 square, falling back to h-[216px] w-[216px] */}
      <View className="h-[216px] w-[216px] items-center justify-center self-center rounded-lg bg-ink-100">
        <ImageIcon size={48} color={colors.ink[300]} />
      </View>
      <View
        accessible
        accessibilityRole="alert"
        className="flex-row items-center gap-space-3 rounded-md bg-owe-100 px-space-4 py-space-3"
      >
        <CircleAlert size={20} color={colors.owe[600]} />
        <Text className="min-w-0 flex-1 text-owe-600 text-caption">
          {message}
        </Text>
      </View>
      <PrimaryButton label="Choose another photo" onPress={onChooseAnother} />
    </>
  );
}

export default function PaymentQrPreviewSheet(
  props: PaymentQrPreviewSheetProps,
) {
  const {
    visible,
    member,
    result,
    mode,
    onSave,
    onChooseAnother,
    onClose,
    onAfterClose,
  } = props;
  const safeAreaInsets = useSafeAreaInsets();
  const copy = qrCopy(member);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onAfterClose={onAfterClose}
      title={copy.title}
      titleAccessibilityLabel={copy.sheetLabel}
      titleSize="title"
      showCloseButton
      closeAccessibilityLabel="Cancel"
      safeAreaInsets={safeAreaInsets}
    >
      <BottomSheetScrollView>
        <View className="gap-space-6 px-space-5 pb-space-8">
          {result.kind === "found" ? (
            <FoundBody
              member={member}
              text={result.text}
              caption={copy.checkSub(mode)}
              onSave={onSave}
              onChooseAnother={onChooseAnother}
            />
          ) : (
            <NotFoundBody
              message={copy.notFound}
              onChooseAnother={onChooseAnother}
            />
          )}
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
