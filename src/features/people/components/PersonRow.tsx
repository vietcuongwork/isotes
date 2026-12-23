import Avatar from "@/components/Avatar";
import { POSITION_TONE, PositionState } from "@/domain/positionTone";
import {
  formatPersonSummary,
  PersonSummary,
} from "@/features/people/helpers/peopleHelpers";
import { tabularNums } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { cn } from "@/utils/cn";
import { getInitial } from "@/utils/utils";
import { ChevronRight, UserMinus } from "lucide-react-native";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { colors } from "@/themes/color";

interface PersonRowProps {
  person: PersonSummary;
  currency: Currency;
  isOpen: boolean;
  canRemove: boolean;
  showDivider: boolean;
  onOpenChange: (open: boolean) => void;
  onPress: () => void;
  onRemove: () => void;
}

const TONE_TEXT: Record<PositionState, string> = {
  get: POSITION_TONE.get.text,
  owe: POSITION_TONE.owe.text,
  square: "text-ink-500",
};

const PANEL_WIDTH = 88;
const FLICK = 500;

export default function PersonRow(props: PersonRowProps) {
  const {
    person,
    currency,
    isOpen,
    canRemove,
    showDivider,
    onOpenChange,
    onPress,
    onRemove,
  } = props;

  const offset = useSharedValue(PANEL_WIDTH);
  const start = useSharedValue(PANEL_WIDTH);

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.get() }],
  }));

  const { count, net } = formatPersonSummary(person, currency);
  const { tone, amount, word } = net;
  const label = [
    person.name,
    count,
    tone === "empty" ? "" : `${amount} ${word}`,
  ]
    .filter(Boolean)
    .join(", ");

  const pan = Gesture.Pan()
    .enabled(canRemove)
    .activeOffsetX([-10, 10])
    .failOffsetY([-10, 10])
    .onStart(() => {
      start.set(offset.get());
    })
    .onUpdate((event) => {
      offset.set(
        Math.min(PANEL_WIDTH, Math.max(0, start.get() + event.translationX)),
      );
    })
    .onEnd((event) => {
      const open =
        event.velocityX < -FLICK ||
        (event.velocityX <= FLICK && offset.get() < PANEL_WIDTH / 2);
      offset.set(withTiming(open ? 0 : PANEL_WIDTH));
      scheduleOnRN(onOpenChange, open);
    });

  useEffect(() => {
    offset.set(withTiming(isOpen ? 0 : PANEL_WIDTH));
  }, [isOpen, offset]);

  return (
    <View className="overflow-hidden">
      <GestureDetector gesture={pan}>
        <Pressable
          onPress={onPress}
          accessible
          accessibilityLabel={label}
          accessibilityActions={
            canRemove ? [{ name: "remove", label: "Remove" }] : undefined
          }
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === "remove") onRemove();
          }}
          className="flex-row items-center gap-space-3 px-space-4 py-space-3"
        >
          <Avatar
            label={getInitial(person.name)}
            color={person.memberColor}
            ringClassName="p-0"
            innerViewClassName="h-space-10 w-space-10"
            textClassName="text-initial-lg"
          />
          <View className={cn("min-w-0 flex-1", isOpen && "mr-[88px]")}>
            <Text className="text-ink-900 text-body" numberOfLines={1}>
              {person.name}
            </Text>
            <Text className="text-ink-500 text-caption">{count}</Text>
          </View>
          {tone !== "empty" && (
            <View className="items-end">
              <Text
                className={cn("text-amount", TONE_TEXT[tone])}
                style={tabularNums}
              >
                {amount}
              </Text>
              <Text className="text-ink-500 text-caption">{word}</Text>
            </View>
          )}
          <ChevronRight size={20} strokeWidth={1.75} color={colors.ink[500]} />
        </Pressable>
      </GestureDetector>

      {showDivider && (
        <View
          pointerEvents="none"
          className={cn(
            "absolute left-space-4 right-space-4 top-0 z-10 h-px bg-ink-100",
            isOpen && "right-[88px]",
          )}
        />
      )}

      <Animated.View
        style={panelStyle}
        className="absolute bottom-0 right-0 top-0 w-[88px]"
        accessibilityElementsHidden={!isOpen}
        importantForAccessibility={isOpen ? "auto" : "no-hide-descendants"}
      >
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${person.name}`}
          className="flex-1 items-center justify-center gap-space-1 bg-owe-100"
        >
          <UserMinus size={20} strokeWidth={1.75} color={colors.owe[600]} />
          <Text className="text-owe-600 text-label">Remove</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}
