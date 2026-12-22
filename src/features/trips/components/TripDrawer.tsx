import TripSwitcherItem from "@/features/trips/components/TripSwitcherItem";
import { useTripSwitcher } from "@/features/trips/hooks/useTripSwitcher";
import { EXPO_ROUTER } from "@/navigation/route";
import { useTripDrawerStore } from "@/stores/useTripDrawerStore";
import { colors } from "@/themes/color";
import {
  useLocalSearchParams,
  useNavigation,
  useRoute,
  useRouter,
} from "expo-router";
import { StackActions } from "expo-router/react-navigation";
import { List, LucideIcon, Plus, X } from "lucide-react-native";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInLeft,
  SlideOutLeft,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const DURATION_MS = 250;

interface DrawerActionProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}

function DrawerAction(props: DrawerActionProps) {
  const { icon: Icon, label, onPress } = props;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-[44px] flex-row items-center gap-space-3"
    >
      <View className="h-space-8 w-space-8 items-center justify-center rounded-pill bg-ink-100">
        <Icon size={20} color={colors.ink[900]} />
      </View>
      <Text className="text-ink-900 text-label">{label}</Text>
    </Pressable>
  );
}

export default function TripDrawer() {
  const isOpen = useTripDrawerStore((state) => state.isOpen);
  const close = useTripDrawerStore((state) => state.close);
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const trips = useTripSwitcher(isOpen, tripId);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const rootNavigation = useNavigation("/");
  const router = useRouter();

  const panelWidth = Math.min(width - 64, 360);

  const handleSelect = (selectedTripId: string) => {
    close();
    if (selectedTripId === tripId) return;
    rootNavigation.dispatch(
      StackActions.replace(route.name, {
        tripId: selectedTripId,
        screen: "expense",
        params: { tripId: selectedTripId },
      }),
    );
  };

  const handleNewTrip = () => {
    close();
    router.push(EXPO_ROUTER.CREATE_TRIP);
  };

  const handleAllTrips = () => {
    close();
    router.dismissTo(EXPO_ROUTER.TRIPS);
  };

  if (!isOpen) return null;

  return (
    <View
      collapsable={false}
      accessibilityViewIsModal
      onAccessibilityEscape={close}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View
        entering={FadeIn.duration(DURATION_MS)}
        exiting={FadeOut.duration(DURATION_MS)}
        style={StyleSheet.absoluteFill}
      >
        <View className="flex-1 bg-scrim">
          <Pressable
            testID="drawer-scrim"
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            onPress={close}
            style={[styles.scrimTarget, { left: panelWidth }]}
          />
        </View>
      </Animated.View>

      <Animated.View
        entering={SlideInLeft.duration(DURATION_MS)}
        exiting={SlideOutLeft.duration(DURATION_MS)}
        style={[styles.panel, { width: panelWidth }]}
      >
        <View
          style={{ paddingTop: insets.top }}
          className="flex-1 rounded-r-xl bg-card px-space-5 pb-space-8 shadow-lifted"
        >
          <Pressable
            testID="drawer-close"
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            onPress={close}
            className="-ml-[10px] h-[44px] w-[44px] items-center justify-center"
          >
            <X size={24} color={colors.ink[900]} />
          </Pressable>

          <Text
            accessibilityRole="header"
            className="mt-space-8 pb-space-2 text-ink-500 text-micro"
          >
            Your trips
          </Text>
          <FlatList
            data={trips}
            keyExtractor={(data) => data.trip.id}
            renderItem={({ item }) => (
              <TripSwitcherItem
                data={item}
                isCurrent={item.trip.id === tripId}
                onPress={() => handleSelect(item.trip.id)}
              />
            )}
            className="-mx-space-3 grow-0"
            contentContainerClassName="gap-space-1"
            showsVerticalScrollIndicator={false}
          />

          <View className="mt-space-4 gap-space-1 border-t border-ink-100 pt-space-3">
            <DrawerAction
              icon={Plus}
              label="New trip"
              onPress={handleNewTrip}
            />
            <DrawerAction
              icon={List}
              label="All trips"
              onPress={handleAllTrips}
            />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { position: "absolute", top: 0, bottom: 0, left: 0 },
  scrimTarget: { position: "absolute", top: 0, bottom: 0, right: 0 },
});
