import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import {
  Camera,
  ChevronDown,
  Play,
  RotateCcw,
  Scissors,
} from "lucide-react-native";
import { forwardRef, useCallback, useEffect, useId, useMemo } from "react";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { BORDER, PLACEHOLDER, POPOVER } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";

interface ClipSheetProps {
  startSeconds: number;
  endSeconds: number | null;
  /** Where the picture is now, for "Set end here". */
  currentTime: number;
  duration: number;
  exporting?: boolean;
  /** True while the clip plays back as a preview. */
  previewing?: boolean;
  message?: string | null;
  /** What the user wrote about the moment; kept for both ways of saving it. */
  note: string;
  onNoteChange: (note: string) => void;
  onAdjustStart: (delta: number) => void;
  onAdjustEnd: (delta: number) => void;
  onSetEndHere: () => void;
  onPreview: () => void;
  onExport: () => void;
  /** Keeps the moment and its note, without cutting a file out of the video. */
  onSave: () => void;
  /** Opens the photo editor at the current moment. */
  onMakePhoto?: () => void;
  /** Hides the sheet and lets the recording run in the player. */
  onMinimise: () => void;
  /** Leaves the editor and throws the marked range away. */
  onCancel: () => void;
  onClose: () => void;
}

const STEPS = [-5, -1, 1, 5];

// The clip editor, as a bottom sheet like the subtitles. One sheet keeps the
// whole moment: the range, a note about it, and the two ways to keep it -
// the note alone, or the note plus a short video cut from the source. The
// video keeps playing behind it, so the end can be marked at the moment the
// user wants.
const ClipSheet = forwardRef<BottomSheetModal, ClipSheetProps>(
  (
    {
      startSeconds,
      endSeconds,
      currentTime,
      duration,
      exporting = false,
      previewing = false,
      message,
      note,
      onNoteChange,
      onAdjustStart,
      onAdjustEnd,
      onSetEndHere,
      onPreview,
      onExport,
      onSave,
      onMakePhoto,
      onMinimise,
      onCancel,
      onClose,
    },
    ref,
  ) => {
    const overlayId = useId();
    // The last button clears the phone's navigation bar.
    const sheetBottom = useBottomInset();
    useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

    const snapPoints = useMemo(() => ["74%"], []);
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

    const length =
      endSeconds != null ? Math.max(0, endSeconds - startSeconds) : null;
    // Both ways of keeping the moment need a finished range: there has to be
    // an end before there is anything to save or to cut.
    const canKeep = endSeconds != null && !exporting;
    const canExport = canKeep;
    // No end yet means the recording is still running: it can be hidden and
    // left to run, and it has not finished, so it cannot be exported.
    const recording = endSeconds == null;

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: POPOVER }}
        handleIndicatorStyle={{ backgroundColor: BORDER }}
        enablePanDownToClose
        android_keyboardInputMode="adjustResize"
        onDismiss={onClose}
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
      >
        {/* The sheet's own scroll view: a plain one grew past the sheet in
            landscape, so the Preview and Export row sat off the screen. */}
        <BottomSheetScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: sheetBottom,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-center justify-between mb-1">
            <View className="flex-row items-center gap-2">
              <Icon as={Scissors} size={18} className="text-foreground" />
              <Text className="text-[22px] leading-[28px] font-bold text-foreground">
                Clip
              </Text>
            </View>
            <View className="flex-row items-center gap-3">
              {recording && (
                <TouchableOpacity
                  onPress={onMinimise}
                  accessibilityRole="button"
                  accessibilityLabel="Minimise the clip and keep recording"
                  className="flex-row items-center gap-1 rounded-md border border-border px-2 py-1"
                >
                  <Icon
                    as={ChevronDown}
                    size={14}
                    className="text-foreground"
                  />
                  <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                    Minimise
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={onCancel}
                accessibilityLabel="Cancel the clip"
                className="px-2 py-1"
              >
                <Text className="text-muted-foreground text-[15px] leading-[22px]">
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text className="text-[13px] leading-[18px] text-muted-foreground mb-5">
            {formatTime(startSeconds)}
            {endSeconds != null ? ` → ${formatTime(endSeconds)}` : " → …"}
            {length != null ? ` · ${formatTime(length)}` : ""}
            {duration > 0 ? ` · video ${formatTime(duration)}` : ""}
          </Text>

          {(
            [
              ["start", "From", startSeconds, onAdjustStart],
              ["end", "To", endSeconds, onAdjustEnd],
            ] as const
          ).map(([which, label, value, adjust]) => (
            <View
              key={which}
              className="flex-row items-center justify-between mb-3"
            >
              <Text className="text-muted-foreground text-[13px] leading-[18px] w-10">
                {label}
              </Text>
              <Text className="text-foreground font-semibold text-[15px] leading-[22px] flex-1 text-center">
                {value != null ? formatTime(value) : "Not set"}
              </Text>
              <View className="flex-row gap-1">
                {STEPS.map((step) => {
                  const off = which === "end" && endSeconds == null;
                  return (
                    <TouchableOpacity
                      key={`${which}-${step}`}
                      onPress={() => adjust(step)}
                      disabled={off || exporting}
                      accessibilityLabel={`${label} ${step > 0 ? "add" : "subtract"} ${Math.abs(step)} seconds`}
                      className={`size-9 rounded-xs items-center justify-center ${off ? "bg-muted/40" : "bg-muted border border-border/60"}`}
                    >
                      <Text
                        className={`text-[13px] leading-[18px] font-semibold ${off ? "text-muted-foreground/50" : "text-foreground"}`}
                      >
                        {step > 0 ? `+${step}` : step}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}

          <TouchableOpacity
            onPress={onSetEndHere}
            disabled={exporting}
            accessibilityLabel="Set the end at the current moment"
            className="h-11 rounded-md border border-border bg-muted/40 items-center justify-center mt-1"
          >
            <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
              Set end here · {formatTime(currentTime)}
            </Text>
          </TouchableOpacity>

          {message && (
            <Text
              className="text-muted-foreground text-[13px] leading-[18px] mt-3 text-center"
              accessibilityLiveRegion="polite"
            >
              {message}
            </Text>
          )}

          <View className="flex-row gap-2 mt-5">
            <TouchableOpacity
              onPress={onPreview}
              disabled={endSeconds == null || exporting}
              accessibilityLabel={
                previewing ? "Stop the preview" : "Preview the clip"
              }
              className={`flex-1 h-11 rounded-md flex-row items-center justify-center gap-1.5 ${endSeconds == null || exporting ? "bg-muted/40" : "bg-muted border border-border/60"}`}
            >
              {previewing ? (
                <Icon as={RotateCcw} size={14} className="text-foreground" />
              ) : (
                <Icon as={Play} size={14} className="text-foreground" />
              )}
              <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                {previewing ? "Stop" : "Preview"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onExport}
              disabled={!canExport}
              accessibilityLabel="Save the clip"
              className={`flex-1 h-11 rounded-md items-center justify-center ${canExport ? "bg-primary" : "bg-muted/40"}`}
            >
              <Text
                className={`text-[15px] leading-[22px] font-bold ${canExport ? "text-primary-foreground" : "text-muted-foreground/60"}`}
              >
                {exporting ? "Saving…" : "Save"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* The other way to keep the moment: the range and the note, with no
              video cut out of the source. It sits under Save because that is
              the button most people reach for, and above the note because the
              note opens the keyboard. */}
          <TouchableOpacity
            onPress={onSave}
            disabled={!canKeep}
            accessibilityLabel="Keep the moment without a video file"
            className={`h-11 rounded-md items-center justify-center mt-2 ${canKeep ? "bg-muted border border-border/60" : "bg-muted/40"}`}
          >
            <Text
              className={`text-[15px] leading-[22px] font-semibold ${canKeep ? "text-foreground" : "text-muted-foreground/60"}`}
            >
              Keep moment
            </Text>
          </TouchableOpacity>

          {onMakePhoto && (
            <TouchableOpacity
              onPress={onMakePhoto}
              disabled={exporting}
              accessibilityLabel="Save a photo of this moment"
              className={`h-11 rounded-md flex-row items-center justify-center gap-2 mt-2 border ${exporting ? "bg-muted/40 border-border/30" : "bg-muted border-border/60"}`}
            >
              <Icon
                as={Camera}
                size={15}
                className={
                  exporting ? "text-muted-foreground/60" : "text-foreground"
                }
              />
              <Text
                className={`text-[15px] leading-[22px] font-semibold ${exporting ? "text-muted-foreground/60" : "text-foreground"}`}
              >
                Save photo · {formatTime(currentTime)}
              </Text>
            </TouchableOpacity>
          )}

          <BottomSheetTextInput
            value={note}
            onChangeText={onNoteChange}
            placeholder="What happens here?"
            placeholderTextColor={PLACEHOLDER}
            multiline
            className="mt-4 bg-muted border border-border/60 rounded-md px-3 py-2 text-foreground min-h-24"
            style={{ textAlignVertical: "top" }}
            accessibilityLabel="Clip note"
          />
        </BottomSheetScrollView>
      </BottomSheetModal>
    );
  },
);

ClipSheet.displayName = "ClipSheet";

export default ClipSheet;
