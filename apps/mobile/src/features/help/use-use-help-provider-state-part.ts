import { usePathname } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HELP_TIP_MS, type HelpTip } from "@/features/help/help-context";
import type { HelpContent } from "@/features/help/types";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { useResponsive } from "@/lib/responsive";
import { useThemeColors } from "@/lib/use-theme-colors";

export const useHelpProviderStatePart = () => {
  const [tip, setTip] = useState<HelpTip | null>(null);
  const [dialog, setDialog] = useState<HelpContent | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progress = useRef(new Animated.Value(1)).current;
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { height, width } = useWindowDimensions();
  const { sideRail } = useResponsive();
  const helpersEnabled = useAppStore(
    (state) => state.settings.helpersEnabled !== false,
  );

  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const clearTip = useCallback(() => {
    clearTimer();
    progress.stopAnimation();
    setTip(null);
  }, [clearTimer, progress]);

  const showHelp = useCallback(
    (content: HelpContent) => {
      if (!helpersEnabled) return;
      clearTimer();
      progress.stopAnimation();
      progress.setValue(1);
      setTip({ content, key: Date.now() });
      Animated.timing(progress, {
        toValue: 0,
        duration: HELP_TIP_MS,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();
      timer.current = setTimeout(() => {
        timer.current = null;
        setTip(null);
      }, HELP_TIP_MS);
    },
    [clearTimer, progress, helpersEnabled],
  );

  const openHelp = useCallback(
    (content: HelpContent) => {
      if (!helpersEnabled) return;
      clearTip();
      setDialog(content);
    },
    [clearTip, helpersEnabled],
  );

  const openTipDialog = useCallback(() => {
    if (!tip) return;
    openHelp(tip.content);
  }, [openHelp, tip]);

  const closeDialog = useCallback(() => setDialog(null), []);

  useEffect(() => {
    if (helpersEnabled) return;
    clearTip();
    setDialog(null);
  }, [helpersEnabled, clearTip]);

  // The label is a temporary note for the screen that showed it. Leaving that
  // screen takes it away; a dialog stays until it is closed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger for clearing the label.
  useEffect(() => {
    clearTip();
  }, [pathname, clearTip]);

  useEffect(() => {
    return () => {
      clearTimer();
      progress.stopAnimation();
    };
  }, [clearTimer, progress]);

  // The help layer counts as an overlay, so onboarding tips stay out of its way.
  useOverlayRegistration(tip !== null || dialog !== null);
  return {
    tip,
    dialog,
    progress,
    pathname,
    insets,
    colors,
    height,
    width,
    sideRail,
    clearTip,
    showHelp,
    openHelp,
    openTipDialog,
    closeDialog,
  };
};
