import { forwardRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { MomentSheetContent } from "@/features/player/components/MomentSheetContent";
import {
  type MomentSheetProps,
  useMomentSheetState,
} from "@/features/player/components/MomentSheetState";

// The moment editor, as a bottom sheet like the subtitles. The note sits near
// the top (just under the range), so the field is not hidden far below the
// controls, and the range rows and actions stay compact in landscape too. The
// video keeps playing behind it, so the end can be marked at the moment the
// user wants.
export const MomentSheet = forwardRef<BottomSheetModal, MomentSheetProps>(
  (props, ref) => {
    const state = useMomentSheetState(props, ref);
    return <MomentSheetContent state={state} />;
  },
);

MomentSheet.displayName = "MomentSheet";
