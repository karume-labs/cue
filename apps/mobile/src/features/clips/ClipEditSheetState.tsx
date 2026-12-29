import { TouchableOpacity, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useClipEditSheetStatePart2 } from "@/features/clips/ClipEditSheetStatePart2";
import type { ClipEditSheetProps } from "@/features/clips/clip-edit-sheet-props";
import { formatTime } from "@/lib/format";

export type { ClipEditSheetProps } from "@/features/clips/clip-edit-sheet-props";

export const STEPS = [-5, -1, 1, 5];

export interface RangeRowProps {
  label: string;
  value: number;
  onAdjust: (delta: number) => void;
  disabled?: boolean;
  accessibilityLabel: string;
}

export const RangeRow = ({
  label,
  value,
  onAdjust,
  disabled,
  accessibilityLabel,
}: RangeRowProps) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-muted-foreground text-[13px] leading-[18px] w-9">
      {label}
    </Text>
    <Text className="text-foreground font-semibold text-[15px] leading-[22px] flex-1 text-center">
      {formatTime(value)}
    </Text>
    <View className="flex-row gap-1">
      {STEPS.map((step) => (
        <TouchableOpacity
          key={`${accessibilityLabel}-${step}`}
          onPress={() => onAdjust(step)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`${accessibilityLabel} ${step > 0 ? "add" : "subtract"} ${Math.abs(step)} seconds`}
          className={`h-8 w-9 rounded-xs items-center justify-center ${
            disabled ? "bg-muted/40" : "bg-muted border border-border/60"
          }`}
        >
          <Text
            className={`text-[13px] leading-[18px] font-semibold ${
              disabled ? "text-muted-foreground/50" : "text-foreground"
            }`}
          >
            {step > 0 ? `+${step}` : step}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

export const ClipEditSheetState = (props: ClipEditSheetProps) => {
  const useClipEditSheetStatePart2Result = useClipEditSheetStatePart2(props);
  const { clip, exporting, message } = useClipEditSheetStatePart2Result;
  const { onClose, colors, sheetBottom } = useClipEditSheetStatePart2Result;
  const { keyboardVisible, compactFooter, snapPoints } =
    useClipEditSheetStatePart2Result;
  const { scrollRef, noteY, sheetRef } = useClipEditSheetStatePart2Result;
  const { handleDismiss, start, end } = useClipEditSheetStatePart2Result;
  const { note, setNote, renderBackdrop } = useClipEditSheetStatePart2Result;
  const { isPhoto, length, canSave } = useClipEditSheetStatePart2Result;
  const { adjustStart, adjustEnd, save } = useClipEditSheetStatePart2Result;
  const { previewButton, saveButton, photoButton } =
    useClipEditSheetStatePart2Result;
  const keepButton = (
    <Button
      variant="outline"
      className={compactFooter ? "flex-1 min-h-11 px-1" : "flex-[1.5] min-h-11"}
      onPress={save}
      disabled={!canSave}
      accessibilityLabel="Keep the moment without cutting a new video"
    >
      <Text className="text-[15px] leading-[22px] font-semibold">
        Keep moment
      </Text>
    </Button>
  );
  return {
    adjustEnd,
    adjustStart,
    clip,
    colors,
    compactFooter,
    end,
    exporting,
    handleDismiss,
    isPhoto,
    keepButton,
    keyboardVisible,
    length,
    message,
    note,
    noteY,
    onClose,
    photoButton,
    previewButton,
    renderBackdrop,
    saveButton,
    scrollRef,
    setNote,
    sheetBottom,
    sheetRef,
    snapPoints,
    start,
  };
};

export const useClipEditSheetState = ClipEditSheetState;
