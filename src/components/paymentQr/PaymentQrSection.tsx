import { Text, View } from "react-native";

import PaymentQrAddRow from "@/components/paymentQr/PaymentQrAddRow";
import PaymentQrTile from "@/components/paymentQr/PaymentQrTile";
import { Member } from "@/types/TExpense";

interface PaymentQrSectionProps {
  member: Member;
  onAdd: () => void;
  onOpen: () => void;
}

// The Person screen's section: a header over the saved code or the Add card
export default function PaymentQrSection(props: PaymentQrSectionProps) {
  const { member, onAdd, onOpen } = props;

  return (
    <View className="mb-space-4 gap-space-2">
      <Text className="px-space-1 text-ink-500 text-micro">Payment QR</Text>
      {member.paymentQr ? (
        <PaymentQrTile
          variant="card"
          member={member}
          text={member.paymentQr}
          onPress={onOpen}
        />
      ) : (
        <PaymentQrAddRow variant="card" member={member} onPress={onAdd} />
      )}
    </View>
  );
}
