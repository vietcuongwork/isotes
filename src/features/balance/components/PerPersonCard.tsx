import Avatar from "@/components/Avatar";
import PersonBalanceRow from "@/features/balance/components/PersonBalanceRow";
import { PaymentRowView } from "@/domain/paymentHistoryView";
import { PersonBalanceRow as Row } from "@/features/balance/helpers/getBalanceView";
import { colors } from "@/themes/color";
import { Member } from "@/types/TExpense";
import { cn } from "@/utils/cn";
import { getInitial } from "@/utils/utils";
import { ChevronDown } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface PerPersonCardProps {
  people: Row[];
  openMemberId: string | null;
  onToggle: (memberId: string) => void;
  onSeeExpenses: (member: Member) => void;
  onSeeAllPayments: (member: Member) => void;
  onRecordPayment: (member: Member) => void;
  onEditPayment: (row: PaymentRowView) => void;
  onAddQr: (member: Member) => void;
  onOpenQr: (member: Member) => void;
  // All square: one folded row until a tap unfolds the full rows
  folded?: { label: string; onUnfold: () => void };
}

// "3 people, all square" over overlapping avatars (board 99–111)
function FoldedRow(props: {
  people: Row[];
  label: string;
  onUnfold: () => void;
}) {
  const { people, label, onUnfold } = props;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, collapsed`}
      onPress={onUnfold}
      className="flex-row items-center gap-space-3 py-space-3"
    >
      {/* Avatar stack: each after the first overlaps by 8, ringed in card */}
      <View className="flex-row">
        {people.map(({ member }, i) => (
          <Avatar
            key={member.id}
            label={getInitial(member.name)}
            color={member.memberColor}
            ringClassName={cn(
              "border-2 border-card p-0",
              i > 0 && "-ml-space-2",
            )}
            innerViewClassName="h-space-8 w-space-8"
            textClassName="text-initial-md"
          />
        ))}
      </View>
      <Text className="min-w-0 flex-1 text-ink-900 text-body" numberOfLines={1}>
        {label}
      </Text>
      <ChevronDown size={20} color={colors.ink[500]} />
    </Pressable>
  );
}

export default function PerPersonCard(props: PerPersonCardProps) {
  const {
    people,
    openMemberId,
    onToggle,
    onSeeExpenses,
    onSeeAllPayments,
    onRecordPayment,
    onEditPayment,
    onAddQr,
    onOpenQr,
    folded,
  } = props;

  return (
    <View className="rounded-lg bg-card p-space-4 shadow-card">
      <Text className="pb-space-1 text-ink-500 text-micro">Per person</Text>
      {folded ? (
        <FoldedRow
          people={people}
          label={folded.label}
          onUnfold={folded.onUnfold}
        />
      ) : (
        people.map((row, i) => (
          <PersonBalanceRow
            key={row.member.id}
            row={row}
            isFirst={i === 0}
            isOpen={row.member.id === openMemberId}
            onToggle={() => onToggle(row.member.id)}
            onSeeExpenses={() => onSeeExpenses(row.member)}
            onSeeAllPayments={() => onSeeAllPayments(row.member)}
            onRecordPayment={() => onRecordPayment(row.member)}
            onEditPayment={onEditPayment}
            onAddQr={() => onAddQr(row.member)}
            onOpenQr={() => onOpenQr(row.member)}
          />
        ))
      )}
    </View>
  );
}
