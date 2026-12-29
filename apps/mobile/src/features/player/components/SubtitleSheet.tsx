import { forwardRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { SubtitleSheetContent } from "@/features/player/components/SubtitleSheetContent";
import {
  type SubtitleSheetProps,
  useSubtitleSheetState,
} from "@/features/player/components/SubtitleSheetState";

export type { SubtitleTrackOption } from "@/features/player/components/SubtitleSheetState";

export const SubtitleSheet = forwardRef<BottomSheetModal, SubtitleSheetProps>(
  (props, ref) => {
    const state = useSubtitleSheetState(props, ref);
    return <SubtitleSheetContent state={state} />;
  },
);

SubtitleSheet.displayName = "SubtitleSheet";
