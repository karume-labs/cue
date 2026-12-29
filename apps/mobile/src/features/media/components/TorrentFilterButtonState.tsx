import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import type { TorrentFilter } from "@/features/media/utils/torrent-groups";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export interface TorrentFilterButtonProps {
  filter: TorrentFilter;
  onFilterChange: (value: TorrentFilter) => void;
  showAllTorrents: boolean;
  onShowAllChange: (value: boolean) => void;
  /** True when the type filter applies (TV list with no episode target). */
  showKindFilter: boolean;
  /** True when duplicate releases are collapsed into the best one. */
  hasCollapsedTorrents: boolean;
}

export interface Draft {
  filter: TorrentFilter;
  showAllTorrents: boolean;
}

export const TorrentFilterButtonState = ({
  filter,
  onFilterChange,
  showAllTorrents,
  onShowAllChange,
  showKindFilter,
  hasCollapsedTorrents,
}: TorrentFilterButtonProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useSheetSnapPoints("50%");
  const [draft, setDraft] = useState<Draft>({ filter, showAllTorrents });

  const appliedCount =
    (showKindFilter && filter !== "all" ? 1 : 0) +
    (hasCollapsedTorrents && showAllTorrents ? 1 : 0);

  const handleOpenPress = useCallback(() => {
    setDraft({ filter, showAllTorrents });
    bottomSheetRef.current?.present();
  }, [filter, showAllTorrents]);

  const handleApply = useCallback(() => {
    if (showKindFilter) onFilterChange(draft.filter);
    if (hasCollapsedTorrents) onShowAllChange(draft.showAllTorrents);
    bottomSheetRef.current?.dismiss();
  }, [
    draft,
    hasCollapsedTorrents,
    onFilterChange,
    onShowAllChange,
    showKindFilter,
  ]);

  const handleReset = useCallback(() => {
    setDraft({ filter: "all", showAllTorrents: false });
    if (showKindFilter) onFilterChange("all");
    if (hasCollapsedTorrents) onShowAllChange(false);
  }, [hasCollapsedTorrents, onFilterChange, onShowAllChange, showKindFilter]);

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
    draft,
    handleApply,
    handleOpenPress,
    handleReset,
    hasCollapsedTorrents,
    overlayId,
    renderBackdrop,
    setDraft,
    sheetBottom,
    showKindFilter,
    snapPoints,
  };
};

export const useTorrentFilterButtonState = TorrentFilterButtonState;
