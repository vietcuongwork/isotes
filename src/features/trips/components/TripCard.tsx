import {
  getPositionLabel,
  POSITION_TONE,
  PositionState,
} from "@/domain/positionTone";
import { getTripCardState } from "@/domain/tripBalance";
import { formatTripCreatedDate, formatTripDateLine } from "@/domain/tripFormat";
import TripAvatarStack from "@/components/TripAvatarStack";
import { TripCardData } from "@/types/TTrips";
import { cn } from "@/utils/cn";
import { tabularNums } from "@/themes/typography";
import { formatDisplayAmount } from "@/utils/currency";
import { Pressable, Text, View } from "react-native";

interface TripCardProps {
  data: TripCardData;
  onPress: () => void;
}

// "All square" has no amount to show
function getBadgeText(state: PositionState, amount: string): string {
  const label = getPositionLabel(state);
  return state === "square" ? label : `${label} ${amount}`;
}

function formatPeopleCount(count: number): string {
  return `${count} ${count === 1 ? "person" : "people"}`;
}

function TripStatusBadge(props: { state: PositionState; text: string }) {
  const { state, text } = props;
  const tone = POSITION_TONE[state];

  return (
    <View className={cn("rounded-pill px-space-3 py-space-1", tone.tint)}>
      <Text style={tabularNums} className={cn("text-label", tone.text)}>
        {text}
      </Text>
    </View>
  );
}

export default function TripCard(props: TripCardProps) {
  const { data, onPress } = props;
  const { trip, members, totalAmount, expenseCount, paymentCount, balance } =
    data;
  const { code, symbol, decimalDigits } = trip.currency;
  const state = getTripCardState({
    expenseCount,
    paymentCount,
    balance,
    decimalDigits,
  });
  const now = new Date();
  const spent = formatDisplayAmount(totalAmount, symbol, decimalDigits);
  // A trip with nothing logged shows no badge, so it doesn't read as settled
  const badge =
    state === "empty"
      ? null
      : {
          state,
          text: getBadgeText(
            state,
            formatDisplayAmount(Math.abs(balance), symbol, decimalDigits),
          ),
        };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[
        trip.name,
        `created ${formatTripCreatedDate(trip.createdAt, now)}`,
        code,
        formatPeopleCount(members.length),
        `spent ${spent}`,
        badge?.text ?? "no expenses yet",
      ].join(", ")}
      className="gap-space-4 rounded-lg bg-card p-space-4 shadow-card"
    >
      {/* Name, date and people */}
      <View className="flex-row items-start justify-between gap-space-3">
        <View className="flex-1 gap-space-1">
          <Text numberOfLines={2} className="text-ink-900 text-heading">
            {trip.name}
          </Text>
          <Text className="text-ink-500 text-caption">
            {formatTripDateLine(trip.createdAt, code, now)}
          </Text>
        </View>
        <TripAvatarStack members={members} />
      </View>

      {/* Spent and position */}
      <View className="flex-row items-center justify-between border-t border-ink-100 pt-space-3">
        <View>
          <Text className="text-ink-500 text-micro">Spent</Text>
          <Text style={tabularNums} className="text-ink-900 text-amount">
            {spent}
          </Text>
        </View>
        {badge && <TripStatusBadge state={badge.state} text={badge.text} />}
      </View>
    </Pressable>
  );
}
