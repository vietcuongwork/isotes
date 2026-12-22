import Raven from "@/components/Raven";
import { EXPO_ROUTER } from "@/navigation/route";
import { colors } from "@/themes/color";
import { useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ChevronRight } from "lucide-react-native";
import { Pressable, ScrollView, Text, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

export default function WelcomeScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView className="flex-1 bg-ink-50" edges={["top"]}>
      {isFocused && <StatusBar style="dark" />}
      <ScrollView
        contentContainerClassName="grow px-space-5 pt-space-4"
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 items-center justify-center">
          <Raven pose="relaxed" height={176} />
        </View>

        <View className="gap-space-4">
          <Text className="text-ink-500 text-micro">
            No account · no paywall · stays on this phone
          </Text>
          <Text className="text-ink-900 text-display">
            Split the trip,{" "}
            <Text className="text-ink-400">not the friendship</Text>
          </Text>
          <Text className="text-ink-700 text-body">
            Add the people, log what you spend, and the raven works out who owes
            whom.
          </Text>

          <View className="flex-row items-center justify-between gap-space-4 pt-space-4">
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(EXPO_ROUTER.TRIPS)}
              className="min-h-[44px] shrink justify-center"
            >
              <Text className="text-ink-700 text-amount">
                {"I've used it before"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start your first trip"
              onPress={() => router.push(EXPO_ROUTER.CREATE_TRIP)}
              className="h-space-16 w-space-16 items-center justify-center rounded-pill bg-ink-900 shadow-lifted"
            >
              <ChevronRight size={24} strokeWidth={1.75} color={colors.card} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
