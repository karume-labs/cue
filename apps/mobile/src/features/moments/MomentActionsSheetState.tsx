import { Image as ImageIcon, Play } from "lucide-react-native";
import type { ForwardedRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { SheetActionGroup } from "@/components/ui/SheetActionGroup";
import { SheetActionTiles } from "@/components/ui/SheetActionTiles";
import { SheetPrimaryAction } from "@/components/ui/SheetPrimaryAction";
import { useMomentActionsSheetStatePart2 } from "@/features/moments/MomentActionsSheetStatePart2";
import type { MomentActionsSheetProps } from "@/features/moments/moment-actions-sheet-props";

export type { MomentActionsSheetProps } from "@/features/moments/moment-actions-sheet-props";

export const MomentActionsSheetState = (
  props: MomentActionsSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const state = useMomentActionsSheetStatePart2(props, ref);
  const {
    moment,
    onPlay,
    onClose,
    colors,
    sheetBottom,
    snapPoints,
    renderBackdrop,
    run,
    isPhoto,
    actions,
    groupActions,
    details,
  } = state;
  const actionsBlock = moment ? (
    <>
      <SheetPrimaryAction
        label={isPhoto ? "Open photo" : "Play moment"}
        icon={isPhoto ? ImageIcon : Play}
        iconClassName={
          isPhoto
            ? "text-primary-foreground"
            : "text-primary-foreground fill-primary-foreground"
        }
        onPress={() => run(onPlay)}
        accessibilityLabel={isPhoto ? "Open photo" : "Play moment"}
      />
      <SheetActionTiles actions={actions} />
      <SheetActionGroup actions={groupActions} />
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

export const useMomentActionsSheetState = MomentActionsSheetState;
