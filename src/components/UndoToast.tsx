import { cn } from "@/utils/cn";
import { useEffect } from "react";
import { AccessibilityInfo, Pressable, Text } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";

interface UndoToastProps {
  message: string;
  onUndo: () => void;
  bottomClassName?: string;
}

export default function UndoToast(props: UndoToastProps) {
  const { message, onUndo, bottomClassName = "bottom-space-8" } = props;

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  return (
    <Animated.View
      entering={FadeInDown}
      exiting={FadeOutDown}
      className={cn(
        "absolute left-space-5 right-space-5 min-h-[52px] flex-row items-center gap-space-3 rounded-md bg-ink-900 py-space-1 pl-space-4 pr-space-1 shadow-lifted",
        bottomClassName,
      )}
    >
      <Text className="flex-1 text-card text-label">{message}</Text>
      <Pressable
        onPress={onUndo}
        accessibilityRole="button"
        className="min-h-[44px] justify-center px-space-3"
      >
        <Text className="text-card text-label">Undo</Text>
      </Pressable>
    </Animated.View>
  );
}
