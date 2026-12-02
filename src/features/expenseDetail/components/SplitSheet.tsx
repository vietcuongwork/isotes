import Avatar from "@/components/Avatar";
import {
  BottomSheet,
  BottomSheetScrollView,
} from "@/components/sheet-keyboard";
import { getSplitSheet } from "@/features/expenseDetail/helpers/expenseDetailHelpers";
import { tabularNums } from "@/themes/typography";
import { Currency } from "@/types/TCreateTrip";
import { Expense, Member } from "@/types/TExpense";
import { ReactElement } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface SplitSheetProps {
  visible: boolean;
  onClose: () => void;
  expense: Expense;
  members: Member[];
  currency: Currency;
}

// NOTE - the board stops the sheet 72 below the window top (844 - 772); the sheet measures its gap from the safe area
const TOP_GAP_FROM_WINDOW = 72;

export default function SplitSheet(props: SplitSheetProps): ReactElement {
  const { visible, onClose, expense, members, currency } = props;
  const insets = useSafeAreaInsets();
  const sheet = getSplitSheet({ expense, members, currency });

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={sheet.title}
      showCloseButton
      closeVariant="done"
      topGap={Math.max(12, TOP_GAP_FROM_WINDOW - insets.top)}
      safeAreaInsets={insets}
    >
      <BottomSheetScrollView>
        <View className="gap-space-4 px-space-5 pb-space-6">
          <View>
            <Text
              style={tabularNums}
              className="text-ink-900 text-hero-amount"
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {sheet.amountLine}
            </Text>
            <Text className="text-ink-500 text-caption">
              {sheet.paidByLine}
            </Text>
          </View>

          <Text className="text-ink-500 text-label">{sheet.countLabel}</Text>

          <View className="gap-space-2">
            {sheet.rows.map((row) => (
              <View
                key={row.id}
                accessible
                accessibilityLabel={row.accessibilityLabel}
                // NOTE - no token for the 56pt row height, falling back to min-h-[56px] (MemberListRow's)
                className="min-h-[56px] flex-row items-center gap-space-3 rounded-md bg-ink-50 px-space-3"
              >
                <Avatar label={row.initial} color={row.color} />
                <View className="min-w-0 flex-1">
                  <Text className="text-ink-900 text-amount" numberOfLines={1}>
                    {row.name}
                  </Text>
                  {(row.caption || row.sharesLabel) && (
                    <Text className="text-ink-500 text-caption">
                      {[row.sharesLabel, row.caption]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  )}
                </View>
                <Text style={tabularNums} className="text-ink-900 text-amount">
                  {row.share}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
