import SkeletonBone from "@/components/skeleton/SkeletonBone";
import SkeletonProvider from "@/components/skeleton/SkeletonProvider";
import { View } from "react-native";

export default function InsightsSkeleton() {
  return (
    <SkeletonProvider>
      <View
        accessible
        accessibilityLabel="Loading insights"
        className="gap-space-6"
      >
        <SkeletonBone className="h-[240px] rounded-lg" />
        <SkeletonBone className="h-[108px] rounded-lg" />
        <SkeletonBone className="h-[200px] rounded-lg" />
        <SkeletonBone className="h-[240px] rounded-lg" />
      </View>
    </SkeletonProvider>
  );
}
