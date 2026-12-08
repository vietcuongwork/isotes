import SkeletonBone from "@/components/skeleton/SkeletonBone";
import SkeletonProvider from "@/components/skeleton/SkeletonProvider";
import { View } from "react-native";

// The four tiles' shapes while the first read is out: Each day, the Per day
// and Biggest pair, By activity, Who it was for
export default function InsightsSkeleton() {
  return (
    <SkeletonProvider>
      <View
        accessible
        accessibilityLabel="Loading insights"
        className="gap-space-6"
      >
        {/* NOTE - no token for the Each day tile's measured 240 height, falling back to h-[240px] */}
        <SkeletonBone className="h-[240px] rounded-lg" />
        {/* NOTE - no token for the Per day pair's measured 108 height, falling back to h-[108px] */}
        <SkeletonBone className="h-[108px] rounded-lg" />
        {/* NOTE - no token for By activity's height, built in Phase 3, falling back to an estimated h-[200px] */}
        <SkeletonBone className="h-[200px] rounded-lg" />
        {/* NOTE - no token for Who it was for's height, built in Phase 3, falling back to an estimated h-[240px] */}
        <SkeletonBone className="h-[240px] rounded-lg" />
      </View>
    </SkeletonProvider>
  );
}
