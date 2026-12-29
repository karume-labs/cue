import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useClipSheetStatePart } from "@/features/player/components/ClipSheetStatePart";
import type { ClipSheetProps } from "@/features/player/components/clip-sheet-props";

export const ClipSheetStatePart2 = (props: ClipSheetProps) => {
  const {
    startSeconds,
    endSeconds,
    currentTime,
    duration,
    exporting = false,
    message,
    note,
    onNoteChange,
    onAdjustStart,
    onAdjustEnd,
    onSetEndHere,
    onExport,
    onSave,
    onMakePhoto,
    onMinimise,
    onCancel,
    onClose,
  } = props;
  const useClipSheetStatePartResult = useClipSheetStatePart(props);
  const { overlayId, snapPoints, sheetBottom } = useClipSheetStatePartResult;
  const { keyboardVisible, compactFooter, scrollRef } =
    useClipSheetStatePartResult;
  const { noteY, renderBackdrop, length } = useClipSheetStatePartResult;
  const { canKeep, canExport, recording } = useClipSheetStatePartResult;
  const { previewButton } = useClipSheetStatePartResult;
  const saveButton = (
    <Button
      className={
        compactFooter ? "flex-[1.5] min-h-11 px-1" : "flex-[1.5] min-h-11"
      }
      loading={exporting}
      onPress={onExport}
      disabled={!canExport}
      accessibilityLabel="Save the clip"
    >
      <Text className="text-[15px] leading-[22px] font-bold">Save</Text>
    </Button>
  );
  const keepButton = (
    <Button
      variant="outline"
      className={compactFooter ? "flex-1 min-h-11 px-1" : "flex-[1.5] min-h-11"}
      onPress={onSave}
      disabled={!canKeep}
      accessibilityLabel="Keep the moment without a video file"
    >
      <Text className="text-[15px] leading-[22px] font-semibold">
        Keep moment
      </Text>
    </Button>
  );
  return {
    startSeconds,
    endSeconds,
    currentTime,
    duration,
    exporting,
    message,
    note,
    onNoteChange,
    onAdjustStart,
    onAdjustEnd,
    onSetEndHere,
    onMakePhoto,
    onMinimise,
    onCancel,
    onClose,
    overlayId,
    snapPoints,
    sheetBottom,
    keyboardVisible,
    compactFooter,
    scrollRef,
    noteY,
    renderBackdrop,
    length,
    recording,
    previewButton,
    saveButton,
    keepButton,
  };
};

export const useClipSheetStatePart2 = ClipSheetStatePart2;
