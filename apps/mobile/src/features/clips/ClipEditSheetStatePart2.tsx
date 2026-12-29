import { Camera, Play } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { useClipEditSheetStatePart } from "@/features/clips/ClipEditSheetStatePart";
import type { ClipEditSheetProps } from "@/features/clips/clip-edit-sheet-props";

export const ClipEditSheetStatePart2 = (props: ClipEditSheetProps) => {
  const {
    clip,
    exporting = false,
    message,
    onClose,
    onPreview,
    onExport,
    onMakePhoto,
  } = props;
  const useClipEditSheetStatePartResult = useClipEditSheetStatePart(props);
  const { colors, sheetBottom, keyboardVisible } =
    useClipEditSheetStatePartResult;
  const { compactFooter, snapPoints, scrollRef } =
    useClipEditSheetStatePartResult;
  const { noteY, sheetRef, handleDismiss } = useClipEditSheetStatePartResult;
  const { start, end, note } = useClipEditSheetStatePartResult;
  const { setNote, renderBackdrop, isPhoto } = useClipEditSheetStatePartResult;
  const { length, canSave, trimmedNote } = useClipEditSheetStatePartResult;
  const { adjustStart, adjustEnd, applyChanges } =
    useClipEditSheetStatePartResult;
  const { save } = useClipEditSheetStatePartResult;
  const preview = () => {
    if (!clip || !canSave) return;
    applyChanges(clip);
    if (onPreview) onPreview(clip.id);
    else onClose();
  };

  const exportRange = () => {
    if (!clip || !canSave || isPhoto || !onExport) return;
    onExport(clip, start, end, trimmedNote);
  };

  const makePhoto = () => {
    if (!clip || !canSave || isPhoto || !onMakePhoto) return;
    onMakePhoto(clip, start, end, trimmedNote);
  };

  const previewButton = (
    <Button
      variant="outline"
      className={compactFooter ? "flex-1 min-h-11 px-1" : "flex-1 min-h-11"}
      onPress={preview}
      disabled={!canSave}
      accessibilityLabel="Preview the clip"
    >
      <Text className="text-[15px] leading-[22px] font-semibold">Preview</Text>
      <Icon as={Play} size={14} className="text-foreground" />
    </Button>
  );
  const saveButton = (
    <Button
      className={
        compactFooter ? "flex-[1.5] min-h-11 px-1" : "flex-[1.5] min-h-11"
      }
      loading={exporting}
      onPress={isPhoto ? save : exportRange}
      disabled={!canSave}
      accessibilityLabel={isPhoto ? "Save clip changes" : "Save the clip"}
    >
      <Text className="text-[15px] leading-[22px] font-bold">
        {isPhoto ? "Save changes" : "Save"}
      </Text>
    </Button>
  );
  const photoButton = onMakePhoto ? (
    <Button
      variant="outline"
      className={compactFooter ? "flex-1 min-h-11 px-1" : "flex-1 min-h-11"}
      onPress={makePhoto}
      disabled={!canSave}
      accessibilityLabel="Save a photo of this moment"
    >
      <Text className="text-[15px] leading-[22px] font-semibold">
        Save photo
      </Text>
      <Icon as={Camera} size={15} className="text-foreground" />
    </Button>
  ) : null;
  return {
    clip,
    exporting,
    message,
    onClose,
    colors,
    sheetBottom,
    keyboardVisible,
    compactFooter,
    snapPoints,
    scrollRef,
    noteY,
    sheetRef,
    handleDismiss,
    start,
    end,
    note,
    setNote,
    renderBackdrop,
    isPhoto,
    length,
    canSave,
    adjustStart,
    adjustEnd,
    save,
    previewButton,
    saveButton,
    photoButton,
  };
};

export const useClipEditSheetStatePart2 = ClipEditSheetStatePart2;
