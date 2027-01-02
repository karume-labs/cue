import type {
  BottomSheetBackdropProps,
  BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import type { KeyCheckStatus } from "@/features/onboarding/components/KeyCheckButton";
import { checkTmdbKey } from "@/features/onboarding/components/TmdbKeySlide";
import { queryClient } from "@/features/shared/components/root-query-client";
import { useKeyboardVisible } from "@/lib/hooks/use-keyboard-visible";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";
import { preloadCues } from "@/services/tmdb/cue-preload";
import { loadTmdbKey, saveTmdbKey } from "@/services/tmdb-key-store";

export const TmdbKeySettingsState = () => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const colors = useThemeColors();
  // The Cancel row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const keyboardVisible = useKeyboardVisible();
  const snapPoints = useSheetSnapPoints("65%");
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const inputY = useRef(0);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<KeyCheckStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadTmdbKey().then((key) => setHasKey(!!key));
  }, []);

  // Once the keyboard has taken its space, bring the key field into view.
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, inputY.current - 12),
        animated: true,
      });
    });
    return () => sub.remove();
  }, []);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  const openSheet = () => {
    setValue("");
    setError(null);
    setSheetOpen(true);
    sheetRef.current?.present();
  };

  const submit = async () => {
    setStatus("checking");
    setError(null);
    setSaved(false);
    const result = await checkTmdbKey(value);
    if (!result.ok) {
      setStatus("rejected");
      setError(result.message);
      return;
    }
    setStatus("accepted");
    await saveTmdbKey(value.trim());
    // Failed title loads on other tabs can recover as soon as the key works.
    void queryClient.invalidateQueries();
    // J6: a valid key is the trigger to fill the curated cache.
    void preloadCues("key saved");
    setHasKey(true);
    setSaved(true);
    setValue("");
    // A short pause so the accepted button is seen before the sheet closes.
    setTimeout(() => sheetRef.current?.dismiss(), 700);
  };
  return {
    colors,
    error,
    hasKey,
    inputY,
    keyboardVisible,
    openSheet,
    renderBackdrop,
    saved,
    scrollRef,
    setError,
    setSheetOpen,
    setStatus,
    setValue,
    sheetBottom,
    sheetOpen,
    sheetRef,
    snapPoints,
    status,
    submit,
    value,
  };
};

export const useTmdbKeySettingsState = TmdbKeySettingsState;
