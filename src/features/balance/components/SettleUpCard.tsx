import Avatar from "@/components/Avatar";
import { TransferRow } from "@/features/balance/helpers/getBalanceView";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { Member } from "@/types/TExpense";
import { cn } from "@/utils/cn";
import { getInitial } from "@/utils/utils";
import { ArrowRight } from "lucide-react-native";
import { Text, View } from "react-native";

interface SettleUpCardProps {
  transfers: TransferRow[];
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

function TransferItem(props: { transfer: TransferRow; isFirst: boolean }) {
  const { transfer, isFirst } = props;
  return (
    <View
      accessible
      accessibilityLabel={`${transfer.sentence} ${transfer.amount}`}
      className={cn(
        "flex-row items-center gap-space-3 py-space-3",
        !isFirst && "border-t border-ink-100",
      )}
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
  );
}

export default function SettleUpCard(props: SettleUpCardProps) {
  const { transfers } = props;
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
        />
      ))}
    </View>
  );
}
