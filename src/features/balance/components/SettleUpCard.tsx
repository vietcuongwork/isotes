import Avatar from "@/components/Avatar";
import { TransferRow } from "@/features/balance/helpers/getBalanceView";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { Member } from "@/types/TExpense";
import { cn } from "@/utils/cn";
import { getInitial } from "@/utils/utils";
import { ArrowRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface SettleUpCardProps {
  transfers: TransferRow[];
  onMarkPaid: (transfer: TransferRow) => void;
}

function TransferAvatar(props: { member: Member }) {
  const { member } = props;
  return (
    <Avatar
      label={getInitial(member.name)}
      color={member.memberColor}
      ringClassName="p-0"
      innerViewClassName="h-space-8 w-space-8"
      textClassName="text-initial-md"
    />
  );
}

// 44 pt target around a 36 pt outlined pill (Main board)
function MarkPaidButton(props: { transfer: TransferRow; onPress: () => void }) {
  const { transfer, onPress } = props;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mark paid: ${transfer.sentence}, ${transfer.amount}`}
      onPress={onPress}
      // NOTE - no token for the 44pt touch target, falling back to h-[44px]
      className="h-[44px] justify-center"
    >
      {/* NOTE - no token for the 36pt pill or its 1.5px border, falling back to h-[36px] and border-[1.5px] (the Main board's values) */}
      <View className="h-[36px] items-center justify-center rounded-pill border-[1.5px] border-ink-900 px-space-4">
        <Text className="text-ink-900 text-label">Mark paid</Text>
      </View>
    </Pressable>
  );
}

function TransferItem(props: {
  transfer: TransferRow;
  isFirst: boolean;
  onMarkPaid: (transfer: TransferRow) => void;
}) {
  const { transfer, isFirst, onMarkPaid } = props;
  return (
    <View
      className={cn(
        "flex-row items-center gap-space-3 py-space-3",
        !isFirst && "border-t border-ink-100",
      )}
    >
      {/* The sentence and amount read as one element; Mark paid is its sibling */}
      <View
        accessible
        accessibilityLabel={`${transfer.sentence} ${transfer.amount}`}
        className="min-w-0 flex-1 flex-row items-center gap-space-3"
      >
        <View className="flex-row items-center gap-space-1">
          <TransferAvatar member={transfer.from} />
          <ArrowRight size={16} color={colors.ink[500]} strokeWidth={1.75} />
          <TransferAvatar member={transfer.to} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-ink-500 text-caption">{transfer.sentence}</Text>
          <Text className="text-ink-900 text-amount-lg" style={tabularNums}>
            {transfer.amount}
          </Text>
        </View>
      </View>
      <MarkPaidButton
        transfer={transfer}
        onPress={() => onMarkPaid(transfer)}
      />
    </View>
  );
}

export default function SettleUpCard(props: SettleUpCardProps) {
  const { transfers, onMarkPaid } = props;
  const count = transfers.length;

  return (
    <View className="rounded-lg bg-card p-space-4 shadow-card">
      <View className="flex-row items-baseline justify-between pb-space-1">
        <Text className="text-ink-500 text-micro">
          {`Settle up · ${count} ${count === 1 ? "transfer" : "transfers"}`}
        </Text>
        <Text className="text-ink-500 text-caption">fewest transfers</Text>
      </View>
      {transfers.map((transfer, i) => (
        <TransferItem
          key={transfer.key}
          transfer={transfer}
          isFirst={i === 0}
          onMarkPaid={onMarkPaid}
        />
      ))}
    </View>
  );
}
