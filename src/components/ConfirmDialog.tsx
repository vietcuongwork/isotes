import Raven from "@/components/Raven";
import { cn } from "@/utils/cn";
import { Modal, Pressable, Text, View } from "react-native";

interface ConfirmDialogProps {
  title: string;
  body: string;
  cancelLabel: string;
  actLabel: string;
  onCancel: () => void;
  onAct: () => void;
  actDisabled?: boolean;
  variant?: "confirm" | "failure";
}

const VARIANTS = {
  confirm: {
    pose: "confused",
    actPill: "bg-owe-100",
    actText: "text-owe-600",
  },
  failure: {
    pose: "sad",
    actPill: "bg-ink-900",
    actText: "text-card",
  },
} as const;

export default function ConfirmDialog(props: ConfirmDialogProps) {
  const {
    title,
    body,
    cancelLabel,
    actLabel,
    onCancel,
    onAct,
    actDisabled,
    variant = "confirm",
  } = props;
  const look = VARIANTS[variant];

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View className="flex-1 items-center justify-center bg-scrim px-space-5">
        <View
          role="alert"
          className="w-full items-center rounded-xl bg-card p-space-6 shadow-lifted"
        >
          <View className="mb-space-4">
            <Raven pose={look.pose} height={140} />
          </View>
          <Text className="text-center text-ink-900 text-heading">{title}</Text>
          <Text className="mt-space-2 text-center text-ink-700 text-body">
            {body}
          </Text>

          <View className="mt-space-6 flex-row gap-space-3">
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              className="h-[52px] flex-1 items-center justify-center rounded-pill bg-ink-100"
            >
              <Text className="text-ink-900 text-body">{cancelLabel}</Text>
            </Pressable>
            <Pressable
              onPress={onAct}
              disabled={actDisabled}
              accessibilityRole="button"
              accessibilityState={{ disabled: !!actDisabled }}
              className={cn(
                "h-[52px] flex-1 items-center justify-center rounded-pill",
                look.actPill,
                actDisabled && "opacity-60",
              )}
            >
              <Text className={cn(look.actText, "text-body")}>{actLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
