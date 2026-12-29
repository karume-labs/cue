import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import type { HistoryFilterButtonProps } from "@/features/history/components/history-filter-button-props";
import type { HistoryFilters } from "@/features/history/history";
import {
  activeHistoryFilterCount,
  DEFAULT_HISTORY_FILTERS,
} from "@/features/history/history";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export const useHistoryFilterButtonStatePart = (
  props: HistoryFilterButtonProps,
) => {
  const { filters, onChange } = props;
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useSheetSnapPoints("80%");
  const [draft, setDraft] = useState<HistoryFilters>(filters);
  const appliedCount = activeHistoryFilterCount(filters);
  const draftCount = activeHistoryFilterCount(draft);

  const handleOpenPress = useCallback(() => {
    setDraft(filters);
    bottomSheetRef.current?.present();
  }, [filters]);

  const handleApply = useCallback(() => {
    onChange(draft);
    bottomSheetRef.current?.dismiss();
  }, [draft, onChange]);

  const handleReset = useCallback(() => {
    setDraft(DEFAULT_HISTORY_FILTERS);
    onChange(DEFAULT_HISTORY_FILTERS);
  }, [onChange]);

  const toggleGenre = useCallback((genre: string) => {
    setDraft((previous) => ({
      ...previous,
      genres: previous.genres.includes(genre)
        ? previous.genres.filter((value) => value !== genre)
        : [...previous.genres, genre],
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
  };
};
