import {
  getPositionLabel,
  POSITION_TONE,
  PositionState,
} from "@/domain/positionTone";
import { getTripCardState } from "@/domain/tripBalance";
import { formatSwitcherMeta } from "@/features/trips/helpers/tripsHelpers";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { TripCardData } from "@/types/TTrips";
import { cn } from "@/utils/cn";
import { formatDisplayAmount } from "@/utils/currency";
import { Check } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface TripSwitcherItemProps {
  data: TripCardData;
  isCurrent: boolean;
  onPress: () => void;
}

// "All square" has no amount to show
function getPositionText(state: PositionState, amount: string): string {
  const label = getPositionLabel(state);
  return state === "square" ? label : `${label} ${amount}`;
}

export default function TripSwitcherItem(props: TripSwitcherItemProps) {
  const { data, isCurrent, onPress } = props;
  const { trip, members, expenseCount, paymentCount, balance } = data;
  const { code, symbol, decimalDigits } = trip.currency;
  const state = getTripCardState({
    expenseCount,
    paymentCount,
    balance,
    decimalDigits,
  });
  const meta = formatSwitcherMeta(code, members.length, expenseCount);
  // A trip with nothing logged shows no position, so it doesn't read as settled
  const position =
    state === "empty"
      ? null
      : {
          state,
          text: getPositionText(
            state,
            formatDisplayAmount(Math.abs(balance), symbol, decimalDigits),
          ),
        };

  return (
    // NOTE - no token for the 44pt touch target, falling back to min-h-[44px]
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: isCurrent }}
      accessibilityLabel={[trip.name, meta, position?.text]
        .filter(Boolean)
        .join(", ")}
      className={cn(
        "min-h-[44px] flex-row items-center gap-space-3 rounded-md px-space-3 py-space-2",
        isCurrent && "bg-shine-100",
      )}
    >
      {/* Name, meta and position */}
      <View className="flex-1">
        <Text className="text-ink-900 text-body">{trip.name}</Text>
        <Text className="text-ink-500 text-caption">{meta}</Text>
        {position && (
          <Text
            style={tabularNums}
            className={cn(
              "mt-space-1 text-label",
              POSITION_TONE[position.state].text,
            )}
          >
            {position.text}
          </Text>
        )}
      </View>
      {isCurrent && <Check size={20} color={colors.shine[700]} />}
    </Pressable>
  );
}
