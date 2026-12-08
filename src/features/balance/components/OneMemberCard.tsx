import { EXPO_ROUTER } from "@/navigation/route";
import { colors } from "@/themes/color";
import { useRouter } from "expo-router";
import { UserPlus } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

interface OneMemberCardProps {
  tripId: string;
}

// Balances need a second person; the button pushes People (board 48–56)
export default function OneMemberCard(props: OneMemberCardProps) {
  const { tripId } = props;
  const router = useRouter();

  return (
    <View className="gap-space-2 rounded-lg bg-card p-space-6 shadow-card">
      <Text className="text-ink-900 text-heading">Just you so far</Text>
      <Text className="text-ink-700 text-body">
        Balances need two or more people. Add the people you&apos;re travelling
        with to split what you&apos;ve spent.
      </Text>
      {/* //NOTE - no token for the 44pt touch target, falling back to h-[44px] */}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(EXPO_ROUTER.PEOPLE(tripId))}
        className="mt-space-2 h-[44px] flex-row items-center gap-space-2 self-start rounded-md bg-ink-100 px-space-4"
      >
        <UserPlus size={20} color={colors.ink[900]} />
        <Text className="text-ink-900 text-label">Add people</Text>
      </Pressable>
    </View>
  );
}
