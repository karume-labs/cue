import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  type BottomSheetScrollViewMethods,
  BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import {
  Camera,
  ChevronDown,
  Play,
  RotateCcw,
  Scissors,
  X,
} from "lucide-react-native";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import {
  Keyboard,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { BORDER, PLACEHOLDER, POPOVER, PRIMARY } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { useKeyboardVisible } from "@/lib/hooks/useKeyboardVisible";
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

const RangeRow = ({
  label,
  value,
  onAdjust,
  disabled,
  accessibilityLabel,
}: {
  label: string;
  value: number | null;
  onAdjust: (delta: number) => void;
  disabled?: boolean;
  accessibilityLabel: string;
}) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-muted-foreground text-[13px] leading-[18px] w-9">
      {label}
    </Text>
    <Text className="text-foreground font-semibold text-[15px] leading-[22px] flex-1 text-center">
      {value != null ? formatTime(value) : "Not set"}
    </Text>
    <View className="flex-row gap-1">
      {STEPS.map((step) => {
        const off = disabled || value == null;
        return (
          <TouchableOpacity
            key={`${accessibilityLabel}-${step}`}
            onPress={() => onAdjust(step)}
            disabled={off}
            accessibilityRole="button"
            accessibilityLabel={`${accessibilityLabel} ${step > 0 ? "add" : "subtract"} ${Math.abs(step)} seconds`}
            className={`h-8 w-9 rounded-xs items-center justify-center ${
              off ? "bg-muted/40" : "bg-muted border border-border/60"
            }`}
          >
            <Text
              className={`text-[13px] leading-[18px] font-semibold ${
                off ? "text-muted-foreground/50" : "text-foreground"
              }`}
            >
              {step > 0 ? `+${step}` : step}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
);

// The clip editor, as a bottom sheet like the subtitles. The note sits near
// the top (just under the range), so the field is not hidden far below the
// controls, and the range rows and actions stay compact in landscape too. The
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
    const snapPoints = useMemo(() => ["86%"], []);
    // The last button clears the phone's navigation bar.
    const sheetBottom = useBottomInset();
    const { width: windowWidth, height: windowHeight } = useWindowDimensions();
    const keyboardVisible = useKeyboardVisible();
    // Landscape puts four buttons in one row so the footer stays short. The
    // width check keeps this off small portrait phones when the keyboard
    // makes the window shorter than it is wide.
    const compactFooter = windowWidth >= 560 && windowHeight < 520;
    const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
    const noteY = useRef(0);
    useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);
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

    const length =
      endSeconds != null ? Math.max(0, endSeconds - startSeconds) : null;
    // Both ways of keeping the moment need a finished range: there has to be
    // an end before there is anything to save or to cut.
    const canKeep = endSeconds != null && !exporting;
    const canExport = canKeep;
    // No end yet means the recording is still running: it can be hidden and
    // left to run, and it has not finished, so it cannot be exported.
    const recording = endSeconds == null;

    const previewButton = (
      <Button
        variant="outline"
        className={compactFooter ? "flex-1 min-h-11 px-1" : "flex-1 min-h-11"}
        onPress={onPreview}
        disabled={endSeconds == null || exporting}
        accessibilityLabel={
          previewing ? "Stop the preview" : "Preview the clip"
        }
      >
        <Icon
          as={previewing ? RotateCcw : Play}
          size={14}
          className="text-foreground"
        />
        <Text className="text-[15px] leading-[22px] font-semibold">
          {previewing ? "Stop" : "Preview"}
        </Text>
      </Button>
    );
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
        className={
          compactFooter ? "flex-1 min-h-11 px-1" : "flex-[1.5] min-h-11"
        }
        onPress={onSave}
        disabled={!canKeep}
        accessibilityLabel="Keep the moment without a video file"
      >
        <Text className="text-[15px] leading-[22px] font-semibold">
          Keep moment
        </Text>
      </Button>
    );
    const photoButton = onMakePhoto ? (
      <Button
        variant="outline"
        className={compactFooter ? "flex-1 min-h-11 px-1" : "flex-1 min-h-11"}
        onPress={onMakePhoto}
        disabled={exporting}
        accessibilityLabel="Save a photo of this moment"
      >
        <Icon as={Camera} size={15} className="text-foreground" />
        <Text className="text-[15px] leading-[22px] font-semibold">
          Save photo
        </Text>
      </Button>
    ) : null;

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: POPOVER }}
        handleIndicatorStyle={{ backgroundColor: BORDER }}
        enablePanDownToClose
        keyboardBehavior="interactive"
        android_keyboardInputMode="adjustResize"
        onDismiss={onClose}
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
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
                  Clip
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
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
                  accessibilityRole="button"
                  className="size-9 items-center justify-center rounded-xs bg-muted"
                >
                  <Icon as={X} size={16} className="text-foreground" />
                </TouchableOpacity>
              </View>
            </View>

            <Text className="text-[13px] leading-[18px] text-muted-foreground mb-3">
              {formatTime(startSeconds)}
              {endSeconds != null
                ? ` → ${formatTime(endSeconds)}`
                : " → not set"}
              {length != null ? ` · ${formatTime(length)}` : ""}
              {duration > 0 ? ` · video ${formatTime(duration)}` : ""}
            </Text>

            {/* Compact range card: From/To rows with ±1s and ±5s steps. */}
            <View className="rounded-md border border-border/60 bg-muted/30 px-3 py-2.5 gap-2">
              <RangeRow
                label="From"
                value={startSeconds}
                onAdjust={onAdjustStart}
                disabled={exporting}
                accessibilityLabel="From"
              />
              <RangeRow
                label="To"
                value={endSeconds}
                onAdjust={onAdjustEnd}
                disabled={exporting}
                accessibilityLabel="To"
              />
            </View>

            <TouchableOpacity
              onPress={onSetEndHere}
              disabled={exporting}
              accessibilityRole="button"
              accessibilityLabel="Set the end at the current moment"
              className="h-10 rounded-md border border-border bg-muted/40 items-center justify-center mt-2"
            >
              <Text className="text-foreground text-[14px] leading-[20px] font-semibold">
                Set end here · {formatTime(currentTime)}
              </Text>
            </TouchableOpacity>

            {/* The note sits directly under the range, so it is never far below
              the controls when the keyboard opens. */}
            <BottomSheetTextInput
              value={note}
              onChangeText={onNoteChange}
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

            {message && (
              <Text
                className="text-muted-foreground text-[13px] leading-[18px] mt-2 text-center"
                accessibilityLiveRegion="polite"
              >
                {message}
              </Text>
            )}
          </BottomSheetScrollView>

          <View
            className={`border-t border-border/40 px-5 ${
              keyboardVisible ? "pt-2" : "pt-3"
            }`}
          >
            {compactFooter ? (
              <View className="flex-row gap-2">
                {photoButton}
                {keepButton}
                {previewButton}
                {saveButton}
              </View>
            ) : (
              <View className={keyboardVisible ? "gap-1.5" : "gap-2"}>
                <View className="flex-row gap-2">
                  {previewButton}
                  {saveButton}
                </View>
                {/* All four actions stay reachable while typing. The scroll
                    area gives the room, and the note scrolls into view. */}
                <View className="flex-row gap-2">
                  {photoButton}
                  {keepButton}
                </View>
              </View>
            )}
          </View>
        </View>
      </BottomSheetModal>
    );
  },
);

ClipSheet.displayName = "ClipSheet";

export default ClipSheet;
