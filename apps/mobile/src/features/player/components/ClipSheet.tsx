import { forwardRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { ClipSheetContent } from "@/features/player/components/ClipSheetContent";
import {
  type ClipSheetProps,
  useClipSheetState,
} from "@/features/player/components/ClipSheetState";

// The clip editor, as a bottom sheet like the subtitles. The note sits near
// the top (just under the range), so the field is not hidden far below the
// controls, and the range rows and actions stay compact in landscape too. The
// video keeps playing behind it, so the end can be marked at the moment the
// user wants.
export const ClipSheet = forwardRef<BottomSheetModal, ClipSheetProps>(
  (props, ref) => {
    const state = useClipSheetState(props, ref);
    return <ClipSheetContent state={state} />;
  },
);

ClipSheet.displayName = "ClipSheet";
