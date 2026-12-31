import { Camera, Play } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { useMomentEditSheetStatePart } from "@/features/moments/MomentEditSheetStatePart";
import type { MomentEditSheetProps } from "@/features/moments/moment-edit-sheet-props";

export const MomentEditSheetStatePart2 = (props: MomentEditSheetProps) => {
  const {
    moment,
    exporting = false,
    message,
    onClose,
    onPreview,
    onExport,
    onMakePhoto,
  } = props;
  const useMomentEditSheetStatePartResult = useMomentEditSheetStatePart(props);
  const { colors, sheetBottom, keyboardVisible } =
    useMomentEditSheetStatePartResult;
  const { compactFooter, snapPoints, scrollRef } =
    useMomentEditSheetStatePartResult;
  const { noteY, sheetRef, handleDismiss } = useMomentEditSheetStatePartResult;
  const { start, end, note } = useMomentEditSheetStatePartResult;
  const { setNote, renderBackdrop, isPhoto } =
    useMomentEditSheetStatePartResult;
  const { length, canSave, trimmedNote } = useMomentEditSheetStatePartResult;
  const { adjustStart, adjustEnd, applyChanges } =
    useMomentEditSheetStatePartResult;
  const { save } = useMomentEditSheetStatePartResult;
  const preview = () => {
    if (!moment || !canSave) return;
    applyChanges(moment);
    if (onPreview) onPreview(moment.id);
    else onClose();
  };

  const exportRange = () => {
    if (!moment || !canSave || isPhoto || !onExport) return;
    onExport(moment, start, end, trimmedNote);
  };

  const makePhoto = () => {
    if (!moment || !canSave || isPhoto || !onMakePhoto) return;
    onMakePhoto(moment, start, end, trimmedNote);
  };

  const previewButton = (
    <Button
      variant="outline"
      className={compactFooter ? "flex-1 min-h-11 px-1" : "flex-1 min-h-11"}
      onPress={preview}
      disabled={!canSave}
      accessibilityLabel="Preview the moment"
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
      accessibilityLabel={isPhoto ? "Save moment changes" : "Save the moment"}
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
    moment,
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

export const useMomentEditSheetStatePart2 = MomentEditSheetStatePart2;
