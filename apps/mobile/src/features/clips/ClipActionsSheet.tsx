import { forwardRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { ClipActionsSheetContent } from "@/features/clips/ClipActionsSheetContent";
import {
  type ClipActionsSheetProps,
  useClipActionsSheetState,
} from "@/features/clips/ClipActionsSheetState";

// The clip actions that do not fit in the card: Play first, then save, edit,
// share and category, then delete. Like the episode actions sheet, the primary
// action sits in its own group at the top, divided from the other actions and
// from the dimmed destructive action at the bottom.
export const ClipActionsSheet = forwardRef<
  BottomSheetModal,
  ClipActionsSheetProps
>((props, ref) => {
  const state = useClipActionsSheetState(props, ref);
  return <ClipActionsSheetContent state={state} />;
});

ClipActionsSheet.displayName = "ClipActionsSheet";
