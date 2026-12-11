import * as Brightness from "expo-brightness";
import { useEffect } from "react";
import { AppState } from "react-native";

// Full brightness while mounted. iOS has no restore call, so keep the level
// read on mount and put it back on unmount and on background (spec rule)
export default function useRaisedBrightness() {
  useEffect(() => {
    let previous: number | null = null;
    let active = true;
    // The view opens from a tap, so the app starts in the foreground
    let foreground = true;
    const raise = () => void Brightness.setBrightnessAsync(1);
    const restore = () => {
      if (previous !== null) void Brightness.setBrightnessAsync(previous);
    };
    void Brightness.getBrightnessAsync().then((level) => {
      if (!active) return;
      previous = level;
      if (foreground) raise(); // else the return to active raises it
    });
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background") {
        foreground = false;
        restore();
      }
      if (state === "active") {
        foreground = true;
        if (previous !== null) raise();
      }
    });
    return () => {
      active = false;
      sub.remove();
      restore();
    };
  }, []);
}
