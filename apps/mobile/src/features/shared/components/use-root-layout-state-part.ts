import "@/styles/global.css";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/inter";
import type { Theme } from "expo-router";
import { DarkTheme, DefaultTheme } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppState, BackHandler } from "react-native";
import { useUniwind } from "uniwind";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { useUpdatesStore } from "@/features/updates/store";
import { applyAppTheme } from "@/lib/app-theme";
import { closeTopSheet } from "@/lib/sheet-back";
import { useThemeColors } from "@/lib/use-theme-colors";
import { scheduleWidgetSync } from "@/services/widgets/widget-sync";
import { useOnboardingStore } from "@/stores/onboarding-store";

export const useRootLayoutStatePart = () => {
  // An open bottom sheet takes the hardware back press: it closes the top
  // sheet and the screen stays where it is. With no sheet open the press falls
  // through to normal navigation.
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () =>
      closeTopSheet(),
    );
    return () => subscription.remove();
  }, []);
  // Keep the home screen widgets in step with saved titles, progress and
  // downloads, including when the app returns to the foreground.
  useEffect(() => {
    scheduleWidgetSync();
    const unsubscribe = useAppStore.subscribe(() => {
      scheduleWidgetSync();
    });
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") scheduleWidgetSync();
    });
    return () => {
      unsubscribe();
      subscription.remove();
    };
  }, []);
  const hasSeenOnboarding = useOnboardingStore(
    (store) => store.hasSeenOnboarding,
  );
  // The Cues list is asked for before the splash goes away, so the first
  // screen already shows the current shelf.
  const [cuesReady, setCuesReady] = useState(false);
  // The branded start overlay: it takes over from the native splash, then
  // fades into the first screen.
  const [splashHandedOff, setSplashHandedOff] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const handleSplashShown = useCallback(() => {
    // The overlay is drawn with the same colour and mark size as the native
    // splash, so it takes over the moment it has laid out.
    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => setSplashHandedOff(true));
  }, []);
  const handleSplashDone = useCallback(() => {
    setSplashDone(true);
  }, []);
  // The splash waits for the startup update check. If that check finds a hard
  // block, the screens stay unmounted and the gate shows as the splash goes.
  const startupCheckDone = useUpdatesStore((state) => state.startupCheckDone);
  const launchBlocked = useUpdatesStore((state) => state.launchBlocked);
  const launchPrompt = useUpdatesStore((state) => state.launchPrompt);
  const hardBlocked = useUpdatesStore((state) => state.hardBlocked);
  // The launch gate owns the screen while a hard block or a launch prompt is
  // open. The screens stay unmounted until the user updates or skips.
  const pendingLaunchGate = launchPrompt || (launchBlocked && hardBlocked);
  const storedTheme = useAppStore((state) => state.settings.theme ?? "device");
  // The resolved theme follows the phone in Device mode, so the navigation
  // theme and status bar always match the colors on screen.
  const { theme } = useUniwind();
  useEffect(() => {
    applyAppTheme(storedTheme);
  }, [storedTheme]);

  const creditsEnabled = useAppStore(
    (state) => state.settings.creditsEnabled ?? true,
  );
  const colors = useThemeColors();
  const navTheme: Theme = useMemo(() => {
    const base = theme === "light" ? DefaultTheme : DarkTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.card,
        text: colors.foreground,
        border: colors.border,
        primary: colors.primary,
        notification: colors.notification,
      },
    };
  }, [theme, colors]);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  // Mount the screens only after Inter is registered, or after the font load
  // fails. A timer could let a cold start draw the screens in the fallback
  // font and then paint them in Inter without a re-measure, which clipped text.
  const bootReady = fontsLoaded || Boolean(fontError);

  // Saved release reminders move to the native poster scheduler on Android, so
  // every reminder shows the title poster with the Cue badge when it fires.
  return {
    hasSeenOnboarding,
    cuesReady,
    setCuesReady,
    splashHandedOff,
    splashDone,
    handleSplashShown,
    handleSplashDone,
    startupCheckDone,
    pendingLaunchGate,
    theme,
    creditsEnabled,
    navTheme,
    bootReady,
  };
};
