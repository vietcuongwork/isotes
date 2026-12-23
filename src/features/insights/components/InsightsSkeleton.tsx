import SkeletonBone from "@/components/skeleton/SkeletonBone";
import { colors } from "@/themes/color";
import { ChevronRight } from "lucide-react-native";
import { Text, View } from "react-native";

// Sizes copy board StateLoading on the Insights canvas. Static class
// strings, since NativeWind can't see a class built at runtime.
// NOTE - no token for the day bars' heights, falling back to h-[40px]…h-[72px]
const DAY_BAR_HEIGHTS = [
  "h-space-10",
  "h-[72px]",
  "h-[56px]",
  "h-[96px]",
  "h-space-8",
  "h-space-16",
  "h-space-12",
];
const ACTIVITY_NAME_WIDTHS = ["w-[55%]", "w-[40%]", "w-[65%]"];
const PERSON_NAME_WIDTHS = ["w-[45%]", "w-[35%]", "w-[55%]"];

function DayBarsBones() {
  return (
    <View className="gap-space-3 rounded-lg bg-card p-space-4 shadow-card">
      <View className="h-space-5 flex-row items-center justify-between">
        <Text className="text-ink-500 text-micro">Each day</Text>
        {/* NOTE - no token for the 72 legend bar, falling back to w-[72px] */}
        <SkeletonBone className="h-space-3 w-[72px]" />
      </View>
      {/* Bars */}
      {/* NOTE - no token for 96, CHART_HEIGHT in DayBarsTile, falling back to h-[96px] */}
      <View className="h-[96px] flex-row items-end gap-space-4">
        {DAY_BAR_HEIGHTS.map((height) => (
          <View key={height} className="flex-1">
            <SkeletonBone className={height} />
          </View>
        ))}
      </View>
      {/* Day labels */}
      <View className="h-space-5 flex-row items-center gap-space-4">
        {DAY_BAR_HEIGHTS.map((height) => (
          <View key={height} className="flex-1 items-center">
            {/* NOTE - no token for the 28 day-label bar, falling back to w-[28px] */}
            <SkeletonBone className="h-space-3 w-[28px]" />
          </View>
        ))}
      </View>
      <Text className="text-ink-500 text-caption">
        Tap a day for its expenses, hold to preview it
      </Text>
    </View>
  );
}

function SpendPairBones() {
  return (
    <View className="flex-row gap-space-2">
      {/* Per day */}
      <View className="flex-1 gap-space-1 rounded-lg bg-card p-space-4 shadow-card">
        <Text className="text-ink-500 text-micro">Per day</Text>
        <View className="h-space-8 justify-center">
          {/* NOTE - no token for the 96 amount bar, falling back to w-[96px] */}
          <SkeletonBone className="h-space-6 w-[96px]" />
        </View>
        <Text className="text-ink-500 text-caption">per spending day</Text>
      </View>

      {/* Biggest: ink-700 bars, since ink-100 glares on the ink-900 tile */}
      <View className="flex-1 gap-space-1 rounded-lg bg-ink-900 p-space-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-ink-300 text-micro">Biggest</Text>
          <ChevronRight size={16} color={colors.ink[300]} />
        </View>
        <View className="h-space-8 justify-center">
          {/* NOTE - no token for the 96 amount bar, falling back to w-[96px] */}
          <SkeletonBone className="h-space-6 w-[96px] bg-ink-700" />
        </View>
        <View className="h-space-5 justify-center">
          {/* NOTE - no token for the 112 title bar, falling back to w-[112px] */}
          <SkeletonBone className="h-space-3 w-[112px] bg-ink-700" />
        </View>
      </View>
    </View>
  );
}

function ActivityBones() {
  return (
    <View className="gap-space-3 rounded-lg bg-card p-space-4 shadow-card">
      <View className="h-space-6 flex-row items-center justify-between">
        <Text className="text-ink-500 text-micro">By activity</Text>
        <SkeletonBone className="h-space-3 w-space-16" />
      </View>
      <SkeletonBone className="h-space-4" />
      <View>
        {ACTIVITY_NAME_WIDTHS.map((width) => (
          // NOTE - no token for the 44 row height, falling back to h-[44px]
          <View
            key={width}
            className="h-[44px] flex-row items-center gap-space-3"
          >
            <SkeletonBone className="h-space-3 w-space-3" />
            <SkeletonBone className="h-space-5 w-space-5" />
            <View className="min-w-0 flex-1">
              <SkeletonBone className={`h-space-3 ${width}`} />
            </View>
            {/* NOTE - no token for the 36 percent column or its 28 bar, falling back to w-[36px], w-[28px] */}
            <View className="w-[36px] items-end">
              <SkeletonBone className="h-space-3 w-[28px]" />
            </View>
            {/* NOTE - no token for the 52 amount bar, falling back to w-[52px] */}
            <View className="w-space-16 items-end">
              <SkeletonBone className="h-space-3 w-[52px]" />
            </View>
            {/* 12 gap + 16 = the 28 the chevron takes, so the columns line up */}
            <View className="w-space-4" />
          </View>
        ))}
      </View>
    </View>
  );
}

function PeopleBones() {
  return (
    <View className="gap-space-3 rounded-lg bg-card p-space-4 shadow-card">
      <View className="gap-space-1">
        <Text className="text-ink-500 text-micro">Who it was for</Text>
        <Text className="text-ink-500 text-caption">
          {"Each person's share of the spending"}
        </Text>
      </View>
      <View>
        {PERSON_NAME_WIDTHS.map((width) => (
          // NOTE - no token for the 52 row height, falling back to h-[52px]
          <View
            key={width}
            className="h-[52px] flex-row items-center gap-space-3"
          >
            <SkeletonBone className="h-space-8 w-space-8 rounded-pill" />
            <View className="min-w-0 flex-1 gap-space-1">
              <View className="h-space-5 flex-row items-center justify-between gap-space-2">
                <SkeletonBone className={`h-space-3 ${width}`} />
                {/* NOTE - no token for the 52 amount bar, falling back to w-[52px] */}
                <SkeletonBone className="h-space-3 w-[52px]" />
              </View>
              <SkeletonBone className="h-space-2 rounded-pill" />
            </View>
            {/* The 20 chevron's place */}
            <View className="w-space-5" />
          </View>
        ))}
      </View>
    </View>
  );
}

// The several-days layout while the first read is out. Needs a
// SkeletonProvider above it, which InsightsScreen shares with the header.
export default function InsightsSkeleton() {
  return (
    <View
      accessible
      accessibilityLabel="Loading insights"
      className="gap-space-6"
    >
      <DayBarsBones />
      <SpendPairBones />
      <ActivityBones />
      <PeopleBones />
    </View>
  );
}
