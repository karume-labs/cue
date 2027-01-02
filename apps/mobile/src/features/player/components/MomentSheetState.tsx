import { Camera } from "lucide-react-native";
import type { ForwardedRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { useMomentSheetStatePart2 } from "@/features/player/components/MomentSheetStatePart2";
import type { MomentSheetProps } from "@/features/player/components/moment-sheet-props";

export type { MomentSheetProps } from "@/features/player/components/moment-sheet-props";

export const MomentSheetState = (
  props: MomentSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const useMomentSheetStatePart2Result = useMomentSheetStatePart2(props);
  const { startSeconds, endSeconds, currentTime } =
    useMomentSheetStatePart2Result;
  const { duration, exporting, message } = useMomentSheetStatePart2Result;
  const { note, onNoteChange, onAdjustStart } = useMomentSheetStatePart2Result;
  const { onAdjustEnd, onSetEndHere, onMakePhoto } =
    useMomentSheetStatePart2Result;
  const { onMinimise, onCancel, onClose } = useMomentSheetStatePart2Result;
  const { overlayId, snapPoints, sheetBottom } = useMomentSheetStatePart2Result;
  const { keyboardVisible, compactFooter, scrollRef } =
    useMomentSheetStatePart2Result;
  const { noteY, renderBackdrop, length } = useMomentSheetStatePart2Result;
  const { recording, previewButton, saveButton } =
    useMomentSheetStatePart2Result;
  const { keepButton } = useMomentSheetStatePart2Result;
  const photoButton = onMakePhoto ? (
    <Button
      variant="outline"
      className={compactFooter ? "flex-1 min-h-11 px-1" : "flex-1 min-h-11"}
      onPress={onMakePhoto}
      disabled={exporting}
      accessibilityLabel="Save a photo of this moment"
    >
      <Icon as={Camera} size={15} className="text-foreground" />
      <Text className="text-[15px] leading-[22px] font-semibold">
        Save photo
      </Text>
    </Button>
  ) : null;
  return {
    compactFooter,
    currentTime,
    duration,
    endSeconds,
    exporting,
    keepButton,
    keyboardVisible,
    length,
    message,
    note,
    noteY,
    onAdjustEnd,
    onAdjustStart,
    onCancel,
    onClose,
    onMinimise,
    onNoteChange,
    onSetEndHere,
    overlayId,
    photoButton,
    previewButton,
    recording,
    ref,
    renderBackdrop,
    saveButton,
    scrollRef,
    sheetBottom,
    snapPoints,
    startSeconds,
  };
};

export const useMomentSheetState = MomentSheetState;
