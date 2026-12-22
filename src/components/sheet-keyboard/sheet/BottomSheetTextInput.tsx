import React, { ComponentRef, Ref } from "react";
import { TextInput, TextInputProps } from "react-native";
import { useOptionalKeyboardHost } from "../keyboard/KeyboardHost";

export interface BottomSheetTextInputProps extends TextInputProps {
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

export function BottomSheetTextInput({
  onFocus,
  onBlur,
  showSoftInputOnFocus = true,
  keyboardAppearance = "light",
  lineBreakModeIOS = "tail",
  ...rest
}: BottomSheetTextInputProps) {
  const host = useOptionalKeyboardHost();
  const deferKeyboard = !!host?.padUp;
  return (
    <TextInput
      {...rest}
      keyboardAppearance={keyboardAppearance}
      lineBreakModeIOS={lineBreakModeIOS}
      showSoftInputOnFocus={showSoftInputOnFocus && !deferKeyboard}
      onFocus={(e) => {
        host?.notifyFocus({ deferredKeyboard: deferKeyboard });
        onFocus?.(e);
      }}
      onBlur={(e) => {
        host?.notifyFocus();
        onBlur?.(e);
      }}
    />
  );
}
