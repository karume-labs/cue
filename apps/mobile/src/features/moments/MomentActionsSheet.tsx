import { forwardRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { MomentActionsSheetContent } from "@/features/moments/MomentActionsSheetContent";
import {
  type MomentActionsSheetProps,
  useMomentActionsSheetState,
} from "@/features/moments/MomentActionsSheetState";

// The moment actions that do not fit in the card: Play first, then save, edit,
// share and category, then delete. Like the episode actions sheet, the primary
// action sits in its own group at the top, divided from the other actions and
// from the dimmed destructive action at the bottom.
export const MomentActionsSheet = forwardRef<
  BottomSheetModal,
  MomentActionsSheetProps
>((props, ref) => {
  const state = useMomentActionsSheetState(props, ref);
  return <MomentActionsSheetContent state={state} />;
});

MomentActionsSheet.displayName = "MomentActionsSheet";
