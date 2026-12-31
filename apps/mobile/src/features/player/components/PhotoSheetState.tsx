import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import { usePhotoSheetStatePart } from "@/features/player/components/PhotoSheetStatePart";
import type { PhotoSheetProps } from "@/features/player/components/photo-sheet-state-values";
import { SHADOW, withAlpha } from "@/lib/colors";
import type { SubtitleCue } from "@/lib/subtitles";

export {
  MAX_OFFSET,
  roundOffset,
  STEP_SECONDS,
} from "@/features/player/components/photo-sheet-state-values";
export type { PhotoSheetProps };

export const scrim = (opacity: number) => withAlpha(SHADOW, opacity);

export interface SectionProps {
  label: string;
  children: React.ReactNode;
}

export const Section = ({ label, children }: SectionProps) => (
  <View className="mb-4">
    <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
      {label}
    </Text>
    {children}
  </View>
);

export const PhotoSheetState = (props: PhotoSheetProps) => {
  const {
    frameTime,
    cues,
    exporting = false,
    message,
    onSave,
    onAddToCarousel,
    onClose,
  } = props;
  const usePhotoSheetStatePartResult = usePhotoSheetStatePart(props);
  const { overlayId, sheetBottom, sheetRef } = usePhotoSheetStatePartResult;
  const { fontSize, setFontSize, color } = usePhotoSheetStatePartResult;
  const { setColor, position, setPosition } = usePhotoSheetStatePartResult;
  const { backgroundOpacity, setBackgroundOpacity, offset } =
    usePhotoSheetStatePartResult;
  const { setOffset, included, setIncluded } = usePhotoSheetStatePartResult;
  const { snapPoints, renderBackdrop, targetTime } =
    usePhotoSheetStatePartResult;
  const { activeCue, selectedLines, shiftOffset } =
    usePhotoSheetStatePartResult;
  const { jumpLine } = usePhotoSheetStatePartResult;
  const toggleCue = (cue: SubtitleCue) => {
    setIncluded((prev) => {
      const next = { ...prev };
      if (next[cue.index] != null) delete next[cue.index];
      else next[cue.index] = cue.text;
      return next;
    });
  };

  const activeIncluded = activeCue != null && included[activeCue.index] != null;
  return {
    activeCue,
    activeIncluded,
    backgroundOpacity,
    color,
    cues,
    exporting,
    fontSize,
    frameTime,
    included,
    jumpLine,
    message,
    offset,
    onAddToCarousel,
    onClose,
    onSave,
    overlayId,
    position,
    renderBackdrop,
    selectedLines,
    setBackgroundOpacity,
    setColor,
    setFontSize,
    setIncluded,
    setOffset,
    setPosition,
    sheetBottom,
    sheetRef,
    shiftOffset,
    snapPoints,
    targetTime,
    toggleCue,
  };
};

export const usePhotoSheetState = PhotoSheetState;
