import SkeletonBone from "@/components/skeleton/SkeletonBone";
import { cn } from "@/utils/cn";
import { View } from "react-native";

interface TripCardSkeletonProps {
  nameWidth: `${number}%`;
}

const NAME_BAR = "h-[16px] my-[6px]";
const CAPTION_BAR = "h-[12px] my-space-1 w-2/5";
const LABEL_BAR = "h-[10px] w-[40px] my-[3px]";
const AMOUNT_BAR = "h-[14px] w-[88px] my-[5px]";
const BADGE_BAR = "h-[28px] w-[136px] rounded-pill";
const DISC_BAR = "h-space-8 w-space-8 rounded-pill";
const DISC_RING = "rounded-pill bg-card p-[2px]";

function AvatarStackSkeleton() {
  return (
    <View className="flex-row">
      {[0, 1, 2].map((index) => (
        <View key={index} className={cn(DISC_RING, index > 0 && "-ml-space-2")}>
          <SkeletonBone className={DISC_BAR} />
        </View>
      ))}
    </View>
  );
}

export default function TripCardSkeleton(props: TripCardSkeletonProps) {
  const { nameWidth } = props;

  return (
    <View className="gap-space-4 rounded-lg bg-card p-space-4 shadow-card">
      <View className="flex-row items-start justify-between gap-space-3">
        <View className="flex-1 gap-space-1">
          <View style={{ width: nameWidth }}>
            <SkeletonBone className={NAME_BAR} />
          </View>
          <SkeletonBone className={CAPTION_BAR} />
        </View>
        <AvatarStackSkeleton />
      </View>

      <View className="flex-row items-center justify-between border-t border-ink-100 pt-space-3">
        <View>
          <SkeletonBone className={LABEL_BAR} />
          <SkeletonBone className={AMOUNT_BAR} />
        </View>
        <SkeletonBone className={BADGE_BAR} />
      </View>
    </View>
  );
}
