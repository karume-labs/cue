import { Camera } from "lucide-react-native";
import type { ForwardedRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { useClipSheetStatePart2 } from "@/features/player/components/ClipSheetStatePart2";
import type { ClipSheetProps } from "@/features/player/components/clip-sheet-props";

export type { ClipSheetProps } from "@/features/player/components/clip-sheet-props";

export const ClipSheetState = (
  props: ClipSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const useClipSheetStatePart2Result = useClipSheetStatePart2(props);
  const { startSeconds, endSeconds, currentTime } =
    useClipSheetStatePart2Result;
  const { duration, exporting, message } = useClipSheetStatePart2Result;
  const { note, onNoteChange, onAdjustStart } = useClipSheetStatePart2Result;
  const { onAdjustEnd, onSetEndHere, onMakePhoto } =
    useClipSheetStatePart2Result;
  const { onMinimise, onCancel, onClose } = useClipSheetStatePart2Result;
  const { overlayId, snapPoints, sheetBottom } = useClipSheetStatePart2Result;
  const { keyboardVisible, compactFooter, scrollRef } =
    useClipSheetStatePart2Result;
  const { noteY, renderBackdrop, length } = useClipSheetStatePart2Result;
  const { recording, previewButton, saveButton } = useClipSheetStatePart2Result;
  const { keepButton } = useClipSheetStatePart2Result;
  const photoButton = onMakePhoto ? (
    <Button
      variant="outline"
      className={compactFooter ? "flex-1 min-h-11 px-1" : "flex-1 min-h-11"}
      onPress={onMakePhoto}
      disabled={exporting}
      accessibilityLabel="Save a photo of this moment"
    >
      <Text className="text-[15px] leading-[22px] font-semibold">
        Save photo
      </Text>
      <Icon as={Camera} size={15} className="text-foreground" />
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

export const useClipSheetState = ClipSheetState;
