import { useRef, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TmdbKeySlideHandle } from "@/features/onboarding/components/TmdbKeySlide";
import { queryClient } from "@/features/shared/components/root-query-client";
import { router } from "@/lib/navigation";
import { useResponsive } from "@/lib/responsive";
import { useThemeColors } from "@/lib/use-theme-colors";
import { preloadCues } from "@/services/tmdb/cue-preload";

// State for the TMDB key onboarding step shown alone from the key error screen.
export const useTmdbGuideState = () => {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();
  const keyRef = useRef<TmdbKeySlideHandle>(null);
  const [keyValid, setKeyValid] = useState(false);
  const [checkingKey, setCheckingKey] = useState(false);
  const [lockedHint, setLockedHint] = useState(false);
  const bottomControlsHeight = Math.max(insets.bottom, 24) + 24 + 48 + 24;
  const goBack = () => router.back();
  const handleContinue = async () => {
    if (checkingKey) return;
    if (keyValid) {
      router.back();
      return;
    }
    setLockedHint(false);
    setCheckingKey(true);
    try {
      const ok = await keyRef.current?.check();
      if (!ok) {
        setLockedHint(true);
        return;
      }
      void queryClient.invalidateQueries();
      void preloadCues("key saved");
    } finally {
      setCheckingKey(false);
    }
  };
  return {
    bottomControlsHeight,
    checkingKey,
    colors,
    goBack,
    gutter,
    handleContinue,
    insets,
    keyRef,
    keyValid,
    lockedHint,
    setCheckingKey,
    setKeyValid,
  };
};
