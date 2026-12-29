import { forwardRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { EpisodeActionsSheetContent } from "@/features/media/components/EpisodeActionsSheetContent";
import {
  type EpisodeActionsSheetProps,
  useEpisodeActionsSheetState,
} from "@/features/media/components/EpisodeActionsSheetState";

// The episode actions that do not fit in the row: Play first (the row button),
// then download, pick another source, share, and mark watched or unwatched.
// The primary action is in its own group at the top, divided from the others.
export const EpisodeActionsSheet = forwardRef<
  BottomSheetModal,
  EpisodeActionsSheetProps
>((props, ref) => {
  const state = useEpisodeActionsSheetState(props, ref);
  return <EpisodeActionsSheetContent state={state} />;
});

EpisodeActionsSheet.displayName = "EpisodeActionsSheet";
