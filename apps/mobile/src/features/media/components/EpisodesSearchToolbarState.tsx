import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import type {
  EpisodeStatusFilter,
  SortKey,
} from "@/features/media/components/SeasonEpisodesSection";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export const SORT_KEYS: SortKey[] = ["episode", "rating", "date"];

export const STATUS_OPTIONS: { label: string; value: EpisodeStatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Watched", value: "watched" },
  { label: "Unwatched", value: "unwatched" },
];

export interface EpisodesSearchToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortBy: SortKey;
  onSortChange: (sortBy: SortKey) => void;
  status: EpisodeStatusFilter;
  onStatusChange: (status: EpisodeStatusFilter) => void;
}

export const EpisodesSearchToolbarState = ({
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  status,
  onStatusChange,
}: EpisodesSearchToolbarProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useSheetSnapPoints("50%");
  const [draftSort, setDraftSort] = useState<SortKey>(sortBy);
  const [draftStatus, setDraftStatus] = useState<EpisodeStatusFilter>(status);
  const appliedCount =
    (sortBy !== "episode" ? 1 : 0) + (status !== "all" ? 1 : 0);

  const handleOpenPress = useCallback(() => {
    setDraftSort(sortBy);
    setDraftStatus(status);
    bottomSheetRef.current?.present();
  }, [sortBy, status]);

  const handleApply = useCallback(() => {
    onSortChange(draftSort);
    onStatusChange(draftStatus);
    bottomSheetRef.current?.dismiss();
  }, [draftSort, draftStatus, onSortChange, onStatusChange]);

  const handleReset = useCallback(() => {
    setDraftSort("episode");
    setDraftStatus("all");
    onSortChange("episode");
    onStatusChange("all");
  }, [onSortChange, onStatusChange]);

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
    appliedCount,
    bottomSheetRef,
    colors,
    draftSort,
    draftStatus,
    handleApply,
    handleOpenPress,
    handleReset,
    onSearchChange,
    overlayId,
    renderBackdrop,
    searchQuery,
    setDraftSort,
    setDraftStatus,
    sheetBottom,
    snapPoints,
  };
};

export const useEpisodesSearchToolbarState = EpisodesSearchToolbarState;
