import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import { Pencil, X } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { TouchableOpacity, useWindowDimensions, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { PLACEHOLDER, PRIMARY } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useControlledSheet } from "@/lib/useControlledSheet";
import { useThemeColors } from "@/lib/useThemeColors";
import { type Clip, useClipsStore } from "@/stores/clipsStore";

interface ClipEditSheetProps {
  clip: Clip | null;
  onClose: () => void;
}

const STEPS = [-5, -1, 1, 5];

const RangeRow = ({
  label,
  value,
  onAdjust,
  accessibilityLabel,
}: {
  label: string;
  value: number;
  onAdjust: (delta: number) => void;
  accessibilityLabel: string;
}) => (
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
          key={`${label}-${step}`}
          onPress={() => onAdjust(step)}
          accessibilityRole="button"
          accessibilityLabel={`${accessibilityLabel} ${step > 0 ? "add" : "subtract"} ${Math.abs(step)} seconds`}
          className="h-8 w-9 rounded-xs items-center justify-center bg-muted border border-border/60"
        >
          <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
            {step > 0 ? `+${step}` : step}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

// Edits a saved clip's range and note without cutting a new file. The saved
// file, if any, stays as it is; the new times apply whenever the moment is
// played from its source.
const ClipEditSheet: React.FC<ClipEditSheetProps> = ({ clip, onClose }) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const { height } = useWindowDimensions();
  const { sheetRef, handleDismiss } = useControlledSheet(clip != null);
  const updateClip = useClipsStore((store) => store.updateClip);
  useOverlayRegistration(clip != null);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!clip) return;
    setStart(clip.startSeconds);
    setEnd(clip.endSeconds);
    setNote(clip.note ?? "");
  }, [clip]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  const isPhoto = clip?.kind === "photo";
  const length = Math.max(0, end - start);
  const canSave = clip != null && (isPhoto || end > start);

  const adjustStart = (delta: number) => {
    setStart((prev) =>
      Math.max(0, Math.min(Math.max(0, end - 1), prev + delta)),
    );
  };

  const adjustEnd = (delta: number) => {
    setEnd((prev) => Math.max(start + 1, prev + delta));
  };

  const save = () => {
    if (!clip || !canSave) return;
    updateClip(clip.id, {
      startSeconds: isPhoto ? clip.startSeconds : start,
      endSeconds: isPhoto ? clip.endSeconds : end,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      maxDynamicContentSize={height * 0.82}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      keyboardBehavior="interactive"
      android_keyboardInputMode="adjustResize"
      enablePanDownToClose
      onDismiss={() => {
        handleDismiss();
        onClose();
      }}
    >
      <BottomSheetScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 4,
          paddingBottom: sheetBottom,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center gap-2">
            <Icon as={Pencil} size={18} className="text-foreground" />
            <Text className="text-[20px] leading-[26px] font-bold text-foreground">
              Edit clip
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close clip editor"
            className="size-9 items-center justify-center rounded-xs bg-muted"
          >
            <Icon as={X} size={16} className="text-foreground" />
          </TouchableOpacity>
        </View>

        {clip ? (
          <>
            <Text
              numberOfLines={2}
              className="text-[15px] leading-[22px] font-semibold text-foreground mb-1"
            >
              {clip.title}
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground mb-3">
              {isPhoto
                ? `Photo at ${formatTime(clip.startSeconds)}`
                : `${formatTime(start)} → ${formatTime(end)} · ${formatTime(length)}`}
            </Text>

            {!isPhoto && (
              <View className="rounded-md border border-border/60 bg-muted/30 px-3 py-2.5 gap-2">
                <RangeRow
                  label="From"
                  value={start}
                  onAdjust={adjustStart}
                  accessibilityLabel="From"
                />
                <RangeRow
                  label="To"
                  value={end}
                  onAdjust={adjustEnd}
                  accessibilityLabel="To"
                />
              </View>
            )}

            <BottomSheetTextInput
              value={note}
              onChangeText={setNote}
              placeholder="Note about this moment"
              placeholderTextColor={PLACEHOLDER}
              multiline
              selectionColor={PRIMARY}
              cursorColor={PRIMARY}
              className="mt-3 bg-muted border border-border/60 rounded-md px-3 py-2 text-foreground text-[15px] leading-[22px] min-h-20"
              style={{ textAlignVertical: "top" }}
              accessibilityLabel="Clip note"
            />

            {clip.path ? (
              <Text className="mt-2 text-[13px] leading-[18px] text-muted-foreground">
                The saved file stays as it is. New times apply when this moment
                plays from its source.
              </Text>
            ) : null}

            <Button
              className="mt-3 min-h-11"
              onPress={save}
              disabled={!canSave}
              accessibilityLabel="Save clip changes"
            >
              <Text className="text-[15px] leading-[22px] font-bold">
                Save changes
              </Text>
            </Button>
          </>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
};

export default ClipEditSheet;
