import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useMomentSheetStatePart } from "@/features/player/components/MomentSheetStatePart";
import type { MomentSheetProps } from "@/features/player/components/moment-sheet-props";

export const MomentSheetStatePart2 = (props: MomentSheetProps) => {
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
  const useMomentSheetStatePartResult = useMomentSheetStatePart(props);
  const { overlayId, snapPoints, sheetBottom } = useMomentSheetStatePartResult;
  const { keyboardVisible, compactFooter, scrollRef } =
    useMomentSheetStatePartResult;
  const { noteY, renderBackdrop, length } = useMomentSheetStatePartResult;
  const { canKeep, canExport, recording } = useMomentSheetStatePartResult;
  const { previewButton } = useMomentSheetStatePartResult;
  const saveButton = (
    <Button
      className={
        compactFooter ? "flex-[1.5] min-h-11 px-1" : "flex-[1.5] min-h-11"
      }
      loading={exporting}
      onPress={onExport}
      disabled={!canExport}
      accessibilityLabel="Save the moment"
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

export const useMomentSheetStatePart2 = MomentSheetStatePart2;
