import { forwardRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { EpisodesSheetContent } from "@/features/player/components/EpisodesSheetContent";
import {
  type EpisodesSheetProps,
  useEpisodesSheetState,
} from "@/features/player/components/EpisodesSheetState";

// In-player episode switcher for shows: pick a season, then tap an episode to
// jump straight to it. The rows are plain views, not a virtualized list: a
// FlashList cannot measure itself inside this scrolling sheet, and the rows it
// failed to draw were the options that did nothing when tapped.
export const EpisodesSheet = forwardRef<BottomSheetModal, EpisodesSheetProps>(
  (props, ref) => {
    const state = useEpisodesSheetState(props, ref);
    return <EpisodesSheetContent state={state} />;
  },
);

EpisodesSheet.displayName = "EpisodesSheet";
