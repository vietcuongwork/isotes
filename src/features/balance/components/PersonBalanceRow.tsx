import Avatar from "@/components/Avatar";
import PaymentQrAddRow from "@/components/paymentQr/PaymentQrAddRow";
import PaymentQrTile from "@/components/paymentQr/PaymentQrTile";
import PaymentHistoryRow from "@/components/paymentHistory/PaymentHistoryRow";
import SquareBadge from "@/components/paymentHistory/SquareBadge";
import BalanceBar from "@/features/balance/components/BalanceBar";
import { PaymentRowView } from "@/domain/paymentHistoryView";
import { PersonBalanceRow as Row } from "@/features/balance/helpers/getBalanceView";
import { colors } from "@/themes/color";
import { tabularNums } from "@/themes/typography";
import { cn } from "@/utils/cn";
import { getInitial } from "@/utils/utils";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Plus,
} from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useReducedMotion,
} from "react-native-reanimated";

interface PersonBalanceRowProps {
  row: Row;
  isFirst: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onSeeExpenses: () => void;
  onSeeAllPayments: () => void;
  onRecordPayment: () => void;
  onEditPayment: (row: PaymentRowView) => void;
  onAddQr: () => void;
  onOpenQr: () => void;
}

const TONE_TEXT: Record<Row["tone"], string> = {
  get: "text-get-600",
  owe: "text-owe-600",
  square: "text-ink-500",
};

export default function PersonBalanceRow(props: PersonBalanceRowProps) {
  const {
    row,
    isFirst,
    isOpen,
    onToggle,
    onSeeExpenses,
    onSeeAllPayments,
    onRecordPayment,
    onEditPayment,
    onAddQr,
    onOpenQr,
  } = props;
  const reduceMotion = useReducedMotion();
  const { member, history } = row;
  const Chevron = isOpen ? ChevronUp : ChevronDown;
  const linkText = member.isOwner
    ? "See your expenses"
    : `See ${member.name}'s expenses`;

  return (
    <Animated.View
      layout={reduceMotion ? undefined : LinearTransition}
      className={cn(!isFirst && "border-t border-ink-100")}
    >
      <Pressable
        accessibilityLabel={`${row.label}, ${isOpen ? "expanded" : "collapsed"}`}
        accessibilityState={{ expanded: isOpen }}
        onPress={onToggle}
        className="flex-row items-center gap-space-3 py-space-3"
      >
        <Avatar
          label={getInitial(member.name)}
          color={member.memberColor}
          ringClassName="p-0"
          innerViewClassName="h-space-8 w-space-8"
          textClassName="text-initial-md"
        />
        <Text
          className="min-w-0 flex-1 text-ink-900 text-body"
          numberOfLines={1}
        >
          {member.name}
        </Text>
        <BalanceBar tone={row.tone} width={row.barWidth} />

        <View className="min-w-[76px] items-end">
          <Text
            className={cn("text-amount", TONE_TEXT[row.tone])}
            style={tabularNums}
          >
            {row.amount}
          </Text>
          <Text className="text-ink-500 text-caption">{row.word}</Text>
        </View>
        <Chevron size={20} color={colors.ink[500]} />
      </Pressable>

      {isOpen && (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          className="gap-space-2 pb-space-4"
        >
          <Text className="text-ink-500 text-caption" style={tabularNums}>
            {row.detail}
          </Text>
          {member.paymentQr ? (
            <PaymentQrTile
              variant="link"
              member={member}
              text={member.paymentQr}
              onPress={onOpenQr}
            />
          ) : (
            <PaymentQrAddRow variant="link" member={member} onPress={onAddQr} />
          )}
          <Pressable
            accessibilityRole="link"
            onPress={onSeeExpenses}
            className="h-[44px] flex-row items-center gap-space-1 self-start"
          >
            <Text className="text-ink-700 text-label">{linkText}</Text>
            <ChevronRight size={16} color={colors.ink[700]} />
          </Pressable>

          {history.badge && (
            <SquareBadge text={history.badge.text} sub={history.badge.sub} />
          )}

          {history.preview.length > 0 ? (
            <View className="gap-space-2">
              {history.preview.map((payment) => (
                <PaymentHistoryRow
                  key={payment.id}
                  row={payment}
                  onPress={onEditPayment}
                />
              ))}
            </View>
          ) : (
            <View className="rounded-md bg-ink-50 p-space-3">
              <Text className="text-ink-500 text-caption">
                No payments yet.
              </Text>
            </View>
          )}

          {(row.canRecord || history.seeAll) && (
            <View className="flex-row items-center">
              {row.canRecord && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Record a payment from ${member.isOwner ? "you" : member.name}`}
                  onPress={onRecordPayment}
                  className="h-[44px] justify-center"
                >
                  <View className="h-[36px] flex-row items-center gap-space-1 rounded-pill border-[1.5px] border-ink-900 px-space-4">
                    <Plus size={16} color={colors.ink[900]} />
                    <Text className="text-ink-900 text-label">
                      Record a payment
                    </Text>
                  </View>
                </Pressable>
              )}
              {history.seeAll && (
                <Pressable
                  accessibilityRole="link"
                  onPress={onSeeAllPayments}
                  className="ml-auto h-[44px] flex-row items-center gap-space-1"
                >
                  <Text className="text-ink-700 text-label">
                    {history.seeAll}
                  </Text>
                  <ChevronRight size={16} color={colors.ink[700]} />
                </Pressable>
              )}
            </View>
          )}
        </Animated.View>
      )}
    </Animated.View>
  );
}
