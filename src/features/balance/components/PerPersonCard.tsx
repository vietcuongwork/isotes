import PersonBalanceRow from "@/features/balance/components/PersonBalanceRow";
import { PersonBalanceRow as Row } from "@/features/balance/helpers/getBalanceView";
import { Member } from "@/types/TExpense";
import { Text, View } from "react-native";

interface PerPersonCardProps {
  people: Row[];
  openMemberId: string | null;
  onToggle: (memberId: string) => void;
  onSeeExpenses: (member: Member) => void;
}

export default function PerPersonCard(props: PerPersonCardProps) {
  const { people, openMemberId, onToggle, onSeeExpenses } = props;

  return (
    <View className="rounded-lg bg-card p-space-4 shadow-card">
      <Text className="pb-space-1 text-ink-500 text-micro">Per person</Text>
      {people.map((row, i) => (
        <PersonBalanceRow
          key={row.member.id}
          row={row}
          isFirst={i === 0}
          isOpen={row.member.id === openMemberId}
          onToggle={() => onToggle(row.member.id)}
          onSeeExpenses={() => onSeeExpenses(row.member)}
        />
      ))}
    </View>
  );
}
