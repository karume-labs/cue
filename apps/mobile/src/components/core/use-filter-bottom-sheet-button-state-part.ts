import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { FilterBottomSheetButtonProps } from "@/components/core/filter-bottom-sheet-button-props";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import type { DownloadFilter, FilterState } from "@/lib/filtering";
import { activeFilterCount, DEFAULT_FILTERS } from "@/lib/filtering";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export const useFilterBottomSheetButtonStatePart = (
  props: FilterBottomSheetButtonProps,
) => {
  const { onFilterChange } = props;
  const colors = useThemeColors();
  // The Apply button clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  // A tip hides while this sheet is open: two layers never stack.
  const overlayId = useId();
  // A sheet that is open when its screen goes away must not leave a mark.
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useSheetSnapPoints("75%");

  const [applied, setApplied] = useState<FilterState>(DEFAULT_FILTERS);
  const [draft, setDraft] = useState<FilterState>(DEFAULT_FILTERS);

  const appliedCount = activeFilterCount(applied);
  const draftCount = activeFilterCount(draft);

  const handleOpenPress = useCallback(() => {
    setDraft(applied);
    bottomSheetRef.current?.present();
  }, [applied]);

  const handleApply = useCallback(() => {
    setApplied(draft);
    onFilterChange?.(draft);
    bottomSheetRef.current?.dismiss();
  }, [draft, onFilterChange]);

  const handleReset = useCallback(() => {
    setDraft(DEFAULT_FILTERS);
    setApplied(DEFAULT_FILTERS);
    onFilterChange?.(DEFAULT_FILTERS);
  }, [onFilterChange]);

  const toggleGenre = useCallback((genre: string) => {
    setDraft((prev) => ({
      ...prev,
      genres: prev.genres.includes(genre)
        ? prev.genres.filter((g) => g !== genre)
        : [...prev.genres, genre],
    }));
  }, []);

  const toggleDownloadState = useCallback((state: DownloadFilter) => {
    setDraft((prev) => ({
      ...prev,
      downloadStates: prev.downloadStates.includes(state)
        ? prev.downloadStates.filter((s) => s !== state)
        : [...prev.downloadStates, state],
    }));
  }, []);
  return {
    colors,
    sheetBottom,
    bottomSheetRef,
    overlayId,
    snapPoints,
    draft,
    setDraft,
    appliedCount,
    draftCount,
    handleOpenPress,
    handleApply,
    handleReset,
    toggleGenre,
    toggleDownloadState,
  };
};
