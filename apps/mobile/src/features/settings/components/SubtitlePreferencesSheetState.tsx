import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import type { ForwardedRef } from "react";
import { useCallback } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useSettings } from "@/features/settings/contexts/SettingsProvider";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export const BACKGROUND_OPACITIES = [
  { label: "None", value: 0 },
  { label: "50%", value: 0.5 },
  { label: "75%", value: 0.75 },
  { label: "Solid", value: 1 },
];

export interface SubtitlePreferencesSheetProps {
  onOpenChange?: (open: boolean) => void;
}

export const SubtitlePreferencesSheetState = (
  { onOpenChange }: SubtitlePreferencesSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const { subtitlePrefs, updateSubtitlePrefs } = useSettings();
  const colors = useThemeColors();
  // The last block clears the phone's navigation bar.
  const sheetBottom = useBottomInset();

  const snapPoints = useSheetSnapPoints("50%");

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
  return {
    colors,
    onOpenChange,
    ref,
    renderBackdrop,
    sheetBottom,
    snapPoints,
    subtitlePrefs,
    updateSubtitlePrefs,
  };
};

export const useSubtitlePreferencesSheetState = SubtitlePreferencesSheetState;
