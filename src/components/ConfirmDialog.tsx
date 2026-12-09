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
  /** Dims the act button while its work runs, so a second tap does nothing */
  actDisabled?: boolean;
  /** "failure" shows the Sad raven and a primary act pill, for a Try again prompt */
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

// DESIGN.md "Dialog": the confirm variant (Confused raven, owe act pill) and the failure variant (Sad raven, primary act pill).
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
        {/* RN has no alertdialog role; alert is the nearest */}
        <View
          role="alert"
          className="w-full items-center rounded-xl bg-card p-space-6 shadow-lifted"
        >
          {/* Raven: Confused or Sad by variant, decorative (no label) */}
          <View className="mb-space-4">
            <Raven pose={look.pose} height={140} />
          </View>
          <Text className="text-center text-ink-900 text-heading">{title}</Text>
          <Text className="mt-space-2 text-center text-ink-700 text-body">
            {body}
          </Text>

          {/* Actions */}
          <View className="mt-space-6 flex-row gap-space-3">
            {/* NOTE - no token for the 52pt pill height, falling back to h-[52px] */}
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              className="h-[52px] flex-1 items-center justify-center rounded-pill bg-ink-100"
            >
              <Text className="text-ink-900 text-body">{cancelLabel}</Text>
            </Pressable>
            {/* NOTE - no token for the 52pt pill height, falling back to h-[52px] (as above) */}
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
