import { useSkeletonOpacity } from "@/components/skeleton/SkeletonProvider";
import { cn } from "@/utils/cn";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

interface SkeletonBoneProps {
  className?: string;
}

export default function SkeletonBone(props: SkeletonBoneProps) {
  const { className } = props;
  const opacity = useSkeletonOpacity();
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn(
        "bg-ink-100",
        !className?.includes("rounded-") && "rounded-sm",
        className,
      )}
      style={animatedStyle}
    />
  );
}
