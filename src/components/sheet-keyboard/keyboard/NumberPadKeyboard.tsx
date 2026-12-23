/** @jsxImportSource react */
import { colors as tokens } from "@/themes/color";
import { CornerDownLeft, Delete } from "lucide-react-native";
import React, { memo, ReactNode, useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NumberPadKey } from "./numberPadLogic";

export interface NumberPadKeyboardProps {
  onKey: (key: NumberPadKey) => void;
  onDone: () => void;
  decimalEnabled?: boolean;
  bottomInset?: number;
}

const ROWS: NumberPadKey[][] = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [".", "0", "000"],
];
const A11Y_LABEL: Partial<Record<NumberPadKey, string>> = {
  ".": "Decimal point",
  "000": "Triple zero",
  backspace: "Delete",
};

const DIGIT_KEYS = new Set<NumberPadKey>([
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "0",
]);

const KEY_HEIGHT = 48;
const GAP = 6;
const BOTTOM_EXTRA = 40;
const REPEAT_DELAY_MS = 450;
const REPEAT_EVERY_MS = 75;

export const NumberPadKeyboard = memo(function NumberPadKeyboard({
  onKey,
  onDone,
  decimalEnabled = true,
  bottomInset = 0,
}: NumberPadKeyboardProps) {
  return (
    <View
      testID="number-pad"
      style={[styles.pad, { paddingBottom: bottomInset + BOTTOM_EXTRA }]}
    >
      <View style={styles.grid}>
        {ROWS.map((row) => (
          <View key={row.join("")} style={styles.row}>
            {row.map((key) => (
              <KeyButton
                key={key}
                label={key}
                a11yLabel={A11Y_LABEL[key] ?? key}
                disabled={key === "." && !decimalEnabled}
                onPress={() => onKey(key)}
                tone={DIGIT_KEYS.has(key) ? "digit" : "function"}
              />
            ))}
          </View>
        ))}
      </View>
      <View style={styles.side}>
        <DeleteKey onKey={onKey} />
        <KeyButton
          label="Done"
          a11yLabel="Done"
          icon={
            <CornerDownLeft size={24} strokeWidth={1.75} color={colors.text} />
          }
          onPress={onDone}
          tone="function"
          tall
        />
      </View>
    </View>
  );
});

const colors = tokens.numberPad;

interface KeyButtonProps {
  label: string;
  a11yLabel: string;
  icon?: ReactNode;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  disabled?: boolean;
  tone?: "digit" | "function";
  tall?: boolean;
}

function KeyButton({
  label,
  a11yLabel,
  icon,
  onPress,
  onPressIn,
  onPressOut,
  disabled,
  tone = "digit",
  tall,
}: KeyButtonProps) {
  const [idle, active] =
    tone === "function"
      ? [colors.fnKey, colors.fnKeyPressed]
      : [colors.key, colors.keyPressed];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={({ pressed }) => [
        styles.key,
        tall && styles.tallKey,
        {
          backgroundColor: pressed ? active : idle,
          opacity: disabled ? 0.35 : 1,
        },
      ]}
    >
      {icon ?? (
        <Text
          style={[
            label === "000" ? styles.tripleZeroLabel : styles.label,
            { color: colors.text },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

function DeleteKey({ onKey }: { onKey: (key: NumberPadKey) => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const start = () => {
    stop();
    onKey("backspace");
    const repeat = () => {
      onKey("backspace");
      timer.current = setTimeout(repeat, REPEAT_EVERY_MS);
    };
    timer.current = setTimeout(repeat, REPEAT_DELAY_MS);
  };

  useEffect(() => stop, []);

  return (
    <KeyButton
      label="⌫"
      a11yLabel="Delete"
      icon={<Delete size={24} strokeWidth={1.75} color={colors.text} />}
      onPressIn={start}
      onPressOut={stop}
      tone="function"
    />
  );
}

const styles = StyleSheet.create({
  pad: {
    flexDirection: "row",
    gap: GAP,
    paddingTop: 23,
    paddingHorizontal: 5,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.bg,
  },
  grid: { flex: 1, gap: GAP },
  row: { flexDirection: "row", gap: GAP },
  side: { width: 80, gap: GAP },
  key: {
    flex: 1,
    height: KEY_HEIGHT,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  tallKey: { flex: 0, height: KEY_HEIGHT * 3 + GAP * 2 },
  label: { fontSize: 22, fontWeight: "400" },
  tripleZeroLabel: { fontSize: 20, fontWeight: "400" },
});
