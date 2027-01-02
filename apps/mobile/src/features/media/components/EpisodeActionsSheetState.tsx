import { Play } from "lucide-react-native";
import type { ForwardedRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { SheetActionTiles } from "@/components/ui/SheetActionTiles";
import { SheetPrimaryAction } from "@/components/ui/SheetPrimaryAction";
import { useEpisodeActionsSheetStatePart2 } from "@/features/media/components/EpisodeActionsSheetStatePart2";
import type { EpisodeActionsSheetProps } from "@/features/media/components/episode-actions-sheet-props";

export type { EpisodeActionsSheetProps } from "@/features/media/components/episode-actions-sheet-props";

export const EpisodeActionsSheetState = (
  props: EpisodeActionsSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const state = useEpisodeActionsSheetStatePart2(props, ref);
  const {
    onPlay,
    onClose,
    colors,
    sheetBottom,
    snapPoints,
    renderBackdrop,
    run,
    actions,
    details,
  } = state;
  const actionsBlock =
    onPlay || actions.length > 0 ? (
      <>
        {onPlay ? (
          <SheetPrimaryAction
            label="Play episode"
            icon={Play}
            iconClassName="text-primary-foreground fill-primary-foreground"
            onPress={() => run(onPlay)}
            accessibilityLabel="Play episode"
          />
        ) : null}
        <SheetActionTiles actions={actions} />
      </>
    ) : null;
  return {
    actionsBlock,
    colors,
    details,
    onClose,
    ref,
    renderBackdrop,
    sheetBottom,
    snapPoints,
  };
};

export const useEpisodeActionsSheetState = EpisodeActionsSheetState;
