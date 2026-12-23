import { cn } from "@/utils/cn";
import { Pressable, Text } from "react-native";

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export default function PrimaryButton(props: PrimaryButtonProps) {
  const { label, onPress, disabled = false } = props;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={cn(
        "h-[52px] items-center justify-center rounded-pill px-space-6",
        disabled ? "bg-ink-100" : "bg-ink-900",
      )}
    >
      <Text
        className={cn("text-body", disabled ? "text-ink-300" : "text-card")}
      >
        {label}
      </Text>
    </Pressable>
  );
}
