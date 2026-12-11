import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { ChevronDown, Play, RotateCcw, Scissors } from "lucide-react-native";
import { forwardRef, useCallback, useEffect, useId, useMemo } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { BORDER, POPOVER } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { setOverlayOpen } from "@/lib/overlayGate";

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
  onAdjustStart: (delta: number) => void;
  onAdjustEnd: (delta: number) => void;
  onSetEndHere: () => void;
  onPreview: () => void;
  onExport: () => void;
  /** Hides the sheet and lets the recording run in the player. */
  onMinimise: () => void;
  /** Leaves the editor and throws the marked range away. */
  onCancel: () => void;
  onClose: () => void;
}

const STEPS = [-5, -1, 1, 5];

// The clip editor, as a bottom sheet like the subtitles. The video keeps
// playing behind it, so the end can be marked at the moment the user wants.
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
      onAdjustStart,
      onAdjustEnd,
      onSetEndHere,
      onPreview,
      onExport,
      onMinimise,
      onCancel,
      onClose,
    },
    ref,
  ) => {
    const overlayId = useId();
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
    const canExport = endSeconds != null && !exporting;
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
        onDismiss={onClose}
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
      >
        <BottomSheetView style={{ flex: 1 }}>
          {/* The sheet's own scroll view kept the taps, so the buttons in here
              never saw them. A plain ScrollView passes them on. */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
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
              className="h-11 rounded-xl border border-border bg-muted/40 items-center justify-center mt-1"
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
                className={`flex-1 h-11 rounded-xl flex-row items-center justify-center gap-1.5 ${endSeconds == null || exporting ? "bg-muted/40" : "bg-muted border border-border/60"}`}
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
                accessibilityLabel="Export the clip"
                className={`flex-1 h-11 rounded-xl items-center justify-center ${canExport ? "bg-primary" : "bg-muted/40"}`}
              >
                <Text
                  className={`text-[15px] leading-[22px] font-bold ${canExport ? "text-primary-foreground" : "text-muted-foreground/60"}`}
                >
                  {exporting ? "Saving…" : "Export"}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

ClipSheet.displayName = "ClipSheet";

export default ClipSheet;
