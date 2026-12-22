import Avatar from "@/components/Avatar";
import { PersonShare } from "@/features/insights/helpers/buildPeopleShares";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { formatDisplayAmount } from "@/utils/currency";
import { getInitial } from "@/utils/utils";
import { ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface PeopleSharesTileProps {
  people: PersonShare[];
  currency: Currency;
  onPressPerson?: (memberId: string) => void;
}

function PersonRow(props: {
  share: PersonShare;
  currency: Currency;
  onPress?: () => void;
}) {
  const { share, currency, onPress } = props;
  const { member, widthRatio } = share;
  const amountText = formatDisplayAmount(
    share.amount,
    currency.symbol,
    currency.decimalDigits,
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${member.name}, ${amountText}`}
      onPress={onPress}
      className="h-[52px] flex-row items-center gap-space-3"
    >
      <Avatar
        label={getInitial(member.name)}
        color={member.memberColor}
        innerViewClassName="h-[32px] w-[32px]"
      />
      <View className="min-w-0 flex-1 gap-space-1">
        <View className="flex-row items-center justify-between gap-space-2">
          <Text
            numberOfLines={1}
            className="min-w-0 flex-1 text-ink-900 text-label"
          >
            {member.name}
          </Text>
          <Text style={tabularNums} className="text-ink-900 text-label">
            {amountText}
          </Text>
        </View>
        <View className="h-[8px] overflow-hidden rounded-pill bg-ink-100">
          <View
            className="h-full rounded-pill"
            style={{
              width: `${widthRatio * 100}%`,
              backgroundColor: colors.member[member.memberColor],
            }}
          />
        </View>
      </View>
      <ChevronRight size={20} color={colors.ink[300]} />
    </Pressable>
  );
}

export default function PeopleSharesTile(props: PeopleSharesTileProps) {
  const { people, currency, onPressPerson } = props;

  return (
    <View className="gap-space-3 rounded-lg bg-card p-space-4 shadow-card">
      <View className="gap-space-1">
        <Text className="text-ink-500 text-micro">Who it was for</Text>
        <Text className="text-ink-500 text-caption">
          {"Each person's share of the spending"}
        </Text>
      </View>
      <View>
        {people.map((share) => (
          <PersonRow
            key={share.member.id}
            share={share}
            currency={currency}
            onPress={
              onPressPerson ? () => onPressPerson(share.member.id) : undefined
            }
          />
        ))}
      </View>
    </View>
  );
}
