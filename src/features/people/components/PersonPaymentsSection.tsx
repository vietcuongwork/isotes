import PaymentHistoryRow from "@/components/paymentHistory/PaymentHistoryRow";
import SquareBadge from "@/components/paymentHistory/SquareBadge";
import {
  PaymentHistoryView,
  PaymentRowView,
} from "@/domain/paymentHistoryView";
import { LayoutChangeEvent, Text, View } from "react-native";

interface PersonPaymentsSectionProps {
  history: PaymentHistoryView;
  onLayout: (event: LayoutChangeEvent) => void;
  onEditPayment: (row: PaymentRowView) => void;
}

// Every payment of one person, above their expenses
export default function PersonPaymentsSection(
  props: PersonPaymentsSectionProps,
) {
  const { history, onLayout, onEditPayment } = props;

  return (
    <View onLayout={onLayout} className="pb-space-6">
      <View className="px-space-1 pb-space-2">
        <Text className="text-ink-500 text-micro">Payments</Text>
      </View>
      <View className="gap-space-2 rounded-lg bg-card p-space-3 shadow-card">
        {history.badge && (
          <SquareBadge text={history.badge.text} sub={history.badge.sub} />
        )}
        {history.rows.length === 0 ? (
          <Text className="text-ink-500 text-caption">No payments yet.</Text>
        ) : (
          history.rows.map((row) => (
            <PaymentHistoryRow key={row.id} row={row} onPress={onEditPayment} />
          ))
        )}
      </View>
    </View>
  );
}
