import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  type BottomSheetScrollViewMethods,
  BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import { Camera, Play, Scissors, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { PLACEHOLDER, PRIMARY } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { useKeyboardVisible } from "@/lib/hooks/useKeyboardVisible";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useControlledSheet } from "@/lib/useControlledSheet";
import { useThemeColors } from "@/lib/useThemeColors";
import { type Clip, useClipsStore } from "@/stores/clipsStore";

interface ClipEditSheetProps {
  clip: Clip | null;
  /** True while a new video file is being cut for the edited range. */
  exporting?: boolean;
  message?: string | null;
  onClose: () => void;
  /** Saves the times and note, then opens the clip in the reel. */
  onPreview?: (id: string) => void;
  /** Cuts a new video file for the edited range. */
  onExport?: (
    clip: Clip,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => void;
  /** Opens the photo editor at the edited start time. */
  onMakePhoto?: (
    clip: Clip,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => void;
}

const STEPS = [-5, -1, 1, 5];

const RangeRow = ({
  label,
  value,
  onAdjust,
  disabled,
  accessibilityLabel,
}: {
  label: string;
  value: number;
  onAdjust: (delta: number) => void;
  disabled?: boolean;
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

// Edits a saved clip with the same layout and actions as the clip sheet in the
// player: the range, a note, preview, save changes, keep the moment without a
// new file, or save a photo from the clip. A saved video file is replaced only
// when Save cuts the new range.
const ClipEditSheet: React.FC<ClipEditSheetProps> = ({
  clip,
  exporting = false,
  message,
  onClose,
  onPreview,
  onExport,
  onMakePhoto,
}) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const keyboardVisible = useKeyboardVisible();
  const snapPoints = useMemo(() => ["86%"], []);
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const noteY = useRef(0);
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

  // Once the keyboard has taken its space, bring the note field into view.
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, noteY.current - 12),
        animated: true,
      });
    });
    return () => sub.remove();
  }, []);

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
  const canSave = clip != null && (isPhoto || end > start) && !exporting;
  const trimmedNote = note.trim() || undefined;

  const adjustStart = (delta: number) => {
    setStart((prev) =>
      Math.max(0, Math.min(Math.max(0, end - 1), prev + delta)),
    );
  };

  const adjustEnd = (delta: number) => {
    setEnd((prev) => Math.max(start + 1, prev + delta));
  };

  const applyChanges = (target: Clip) => {
    updateClip(target.id, {
      startSeconds: isPhoto ? target.startSeconds : start,
      endSeconds: isPhoto ? target.endSeconds : end,
      note: trimmedNote,
    });
  };

  const save = () => {
    if (!clip || !canSave) return;
    applyChanges(clip);
    onClose();
  };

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

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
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
      <View
        style={{
          flex: 1,
          paddingBottom: keyboardVisible ? 8 : sheetBottom,
        }}
      >
        <BottomSheetScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 4,
            paddingBottom: keyboardVisible ? 8 : 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-center justify-between mb-1">
            <View className="flex-row items-center gap-2">
              <Icon as={Scissors} size={18} className="text-foreground" />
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
                className="text-[15px] leading-[22px] font-semibold text-foreground mb-0.5"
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
                    disabled={exporting}
                    accessibilityLabel="From"
                  />
                  <RangeRow
                    label="To"
                    value={end}
                    onAdjust={adjustEnd}
                    disabled={exporting}
                    accessibilityLabel="To"
                  />
                </View>
              )}

              <BottomSheetTextInput
                value={note}
                onChangeText={setNote}
                onLayout={(event) => {
                  noteY.current = event.nativeEvent.layout.y;
                }}
                placeholder="What happens here?"
                placeholderTextColor={PLACEHOLDER}
                multiline
                selectionColor={PRIMARY}
                cursorColor={PRIMARY}
                className="mt-3 bg-muted border border-border/60 rounded-md px-3 py-2 text-foreground text-[15px] leading-[22px] min-h-20"
                style={{ textAlignVertical: "top" }}
                accessibilityLabel="Clip note"
              />

              {!isPhoto && clip.path ? (
                <Text className="mt-2 text-[13px] leading-[18px] text-muted-foreground">
                  Save cuts a new video for this range. Keep moment saves the
                  times and note without cutting a new file.
                </Text>
              ) : null}

              {message && (
                <Text
                  className="text-muted-foreground text-[13px] leading-[18px] mt-2 text-center"
                  accessibilityLiveRegion="polite"
                >
                  {message}
                </Text>
              )}
            </>
          ) : null}
        </BottomSheetScrollView>

        {clip ? (
          <View
            className={`border-t border-border/40 px-5 ${
              keyboardVisible ? "pt-2 gap-1.5" : "pt-3 gap-2"
            }`}
          >
            <View className="flex-row gap-2">
              <Button
                variant="outline"
                className="flex-1 min-h-11"
                onPress={preview}
                disabled={!canSave}
                accessibilityLabel="Preview the clip"
              >
                <Icon as={Play} size={14} className="text-foreground" />
                <Text className="text-[15px] leading-[22px] font-semibold">
                  Preview
                </Text>
              </Button>
              <Button
                className="flex-[1.5] min-h-11"
                loading={exporting}
                onPress={isPhoto ? save : exportRange}
                disabled={!canSave}
                accessibilityLabel={
                  isPhoto ? "Save clip changes" : "Save the clip"
                }
              >
                <Text className="text-[15px] leading-[22px] font-bold">
                  {isPhoto ? "Save changes" : "Save"}
                </Text>
              </Button>
            </View>

            {/* All four actions stay reachable while typing. The scroll area
                gives the room, and the note scrolls into view. */}
            {!isPhoto && (
              <View className="flex-row gap-2">
                {onMakePhoto && (
                  <Button
                    variant="outline"
                    className="flex-1 min-h-11"
                    onPress={makePhoto}
                    disabled={!canSave}
                    accessibilityLabel="Save a photo of this moment"
                  >
                    <Icon as={Camera} size={15} className="text-foreground" />
                    <Text className="text-[15px] leading-[22px] font-semibold">
                      Save photo
                    </Text>
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="flex-[1.5] min-h-11"
                  onPress={save}
                  disabled={!canSave}
                  accessibilityLabel="Keep the moment without cutting a new video"
                >
                  <Text className="text-[15px] leading-[22px] font-semibold">
                    Keep moment
                  </Text>
                </Button>
              </View>
            )}
          </View>
        ) : null}
      </View>
    </BottomSheetModal>
  );
};

export default ClipEditSheet;
