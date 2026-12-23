import { useDatabaseMigrations, useStudio } from "@/db/client";
import { sweepOrphanPhotos } from "@/domain/photoFiles";
import { useFonts } from "expo-font";
import { useEffect } from "react";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import * as SystemUI from "expo-system-ui";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { fonts } from "@/assets/fonts";
import { colors } from "@/themes/color";
import "../../global.css";
import { FlashList } from "@shopify/flash-list";
import { remapProps } from "nativewind";

remapProps(FlashList, { contentContainerClassName: "contentContainerStyle" });

SystemUI.setBackgroundColorAsync(colors.ink[50]);

const AppTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.ink[50],
    card: "#0a0a0a",
  },
};

export default function RootLayout() {
  const [fontLoaded] = useFonts(fonts);
  const { success: migrationReady, error: migrationError } =
    useDatabaseMigrations();
  useStudio();

  useEffect(() => {
    if (migrationError)
      console.error("[lifecycle] migration failed", migrationError);
  }, [migrationError]);
  useEffect(() => {
    if (__DEV__ && fontLoaded && migrationReady)
      console.log("[lifecycle] ready");
  }, [fontLoaded, migrationReady]);

  useEffect(() => {
    if (!migrationReady) return;
    sweepOrphanPhotos().catch((error) => {
      if (__DEV__) console.warn("[photos] sweep failed", error);
    });
  }, [migrationReady]);

  if (!fontLoaded || !migrationReady) {
    return null;
  }
  return (
    <GestureHandlerRootView style={styles.root}>
      <KeyboardProvider>
        <ThemeProvider value={AppTheme}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.ink[50] },
            }}
          />
        </ThemeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
