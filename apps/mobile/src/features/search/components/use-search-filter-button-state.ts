import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Keyboard } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import {
  activeSearchFilterCount,
  DEFAULT_SEARCH_FILTERS,
  type SearchFilters,
} from "@/features/search/search-filters";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

type YearKey = "yearFrom" | "yearTo";

export interface SearchFilterButtonProps {
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
}

export const useSearchFilterButtonState = ({
  filters,
  onChange,
}: SearchFilterButtonProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useSheetSnapPoints("85%");
  const [draft, setDraft] = useState<SearchFilters>(filters);
  const [yearFromText, setYearFromText] = useState(
    filters.yearFrom != null ? String(filters.yearFrom) : "",
  );
  const [yearToText, setYearToText] = useState(
    filters.yearTo != null ? String(filters.yearTo) : "",
  );
  const appliedCount = activeSearchFilterCount(filters);
  const draftCount = activeSearchFilterCount(draft);

  const handleOpenPress = useCallback(() => {
    Keyboard.dismiss();
    setDraft(filters);
    setYearFromText(filters.yearFrom != null ? String(filters.yearFrom) : "");
    setYearToText(filters.yearTo != null ? String(filters.yearTo) : "");
    bottomSheetRef.current?.present();
  }, [filters]);

  const handleApply = useCallback(() => {
    const next = { ...draft };
    if (
      next.yearFrom != null &&
      next.yearTo != null &&
      next.yearFrom > next.yearTo
    ) {
      next.yearFrom = draft.yearTo;
      next.yearTo = draft.yearFrom;
    }
    onChange(next);
    bottomSheetRef.current?.dismiss();
  }, [draft, onChange]);

  const handleReset = useCallback(() => {
    setDraft(DEFAULT_SEARCH_FILTERS);
    setYearFromText("");
    setYearToText("");
    onChange(DEFAULT_SEARCH_FILTERS);
  }, [onChange]);

  const setYearText = useCallback((key: YearKey, text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 4);
    if (key === "yearFrom") setYearFromText(digits);
    else setYearToText(digits);
    const value = digits.length === 4 ? Number(digits) : null;
    setDraft((previous) => ({ ...previous, [key]: value }));
  }, []);

  const toggleGenre = useCallback((genre: string) => {
    setDraft((previous) => ({
      ...previous,
      genres: previous.genres.includes(genre)
        ? previous.genres.filter((value) => value !== genre)
        : [...previous.genres, genre],
    }));
  }, []);

  return {
    appliedCount,
    bottomSheetRef,
    colors,
    draft,
    draftCount,
    handleApply,
    handleOpenPress,
    handleReset,
    overlayId,
    setDraft,
    setYearText,
    sheetBottom,
    snapPoints,
    toggleGenre,
    yearFromText,
    yearToText,
  };
};
