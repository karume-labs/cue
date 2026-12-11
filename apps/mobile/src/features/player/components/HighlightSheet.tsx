import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { Highlighter } from "lucide-react-native";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { BORDER, POPOVER } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { setOverlayOpen } from "@/lib/overlayGate";

interface HighlightSheetProps {
  /** Where the highlight starts: the moment of the tap. */
  startSeconds: number;
  /** End picked with "Set end here", when the user picked one. */
  endSeconds?: number | null;
  /** Where the picture is now, for "Set end here". */
  currentTime: number;
  duration: number;
  episodeLabel?: string | null;
  message?: string | null;
  onSetEndHere: () => void;
  onSave: (startSeconds: number, endSeconds: number, note: string) => void;
  onClose: () => void;
}

const DEFAULT_LENGTH = 15;
const STEPS = [-5, -1, 1, 5];

// The highlight editor, as a bottom sheet like the subtitles. The highlight is
// a range: the start is the moment of the tap, and the end comes from the
// steppers or from the moment on screen. The picture keeps playing behind it.
const HighlightSheet = forwardRef<BottomSheetModal, HighlightSheetProps>(
  (
    {
      startSeconds,
      endSeconds,
      currentTime,
      duration,
      episodeLabel,
      message,
      onSetEndHere,
      onSave,
      onClose,
    },
    ref,
  ) => {
    const overlayId = useId();
    useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

    const [note, setNote] = useState("");
    const [start, setStart] = useState(0);
    const [end, setEnd] = useState(0);

    const limit = duration > 0 ? duration : startSeconds + DEFAULT_LENGTH;

    // The parent sets the start on the tap and the end on "Set end here", so
    // the editor follows both without losing the note.
    useEffect(() => {
      const nextStart = Math.max(0, Math.min(startSeconds, limit));
      setStart(nextStart);
      const wanted =
        endSeconds != null && endSeconds > nextStart
          ? endSeconds
          : nextStart + DEFAULT_LENGTH;
      setEnd(Math.min(limit, Math.max(nextStart + 1, wanted)));
    }, [startSeconds, endSeconds, limit]);

    const shift = (which: "start" | "end", delta: number) => {
      if (which === "start") {
        setStart(Math.max(0, Math.min(start + delta, end - 1)));
        return;
      }
      setEnd(Math.max(start + 1, Math.min(limit, end + delta)));
    };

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

    const snapPoints = useMemo(() => ["92%"], []);

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: POPOVER }}
        handleIndicatorStyle={{ backgroundColor: BORDER }}
        enablePanDownToClose
        android_keyboardInputMode="adjustResize"
        onDismiss={() => {
          setNote("");
          onClose();
        }}
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
      >
        <BottomSheetView style={{ flex: 1 }}>
          {/* The sheet's own scroll view kept the taps, so the rows in here
              never saw them. A plain ScrollView passes them on. */}
          <ScrollView
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
          >
            <View className="flex-row items-center gap-2 mb-1">
              <Icon as={Highlighter} size={18} className="text-foreground" />
              <Text className="text-[22px] leading-[28px] font-bold text-foreground">
                Save highlight
              </Text>
            </View>
            <Text className="text-[13px] leading-[18px] text-muted-foreground mb-5">
              {episodeLabel ? `${episodeLabel} · ` : ""}
              {formatTime(start)} → {formatTime(end)} ·{" "}
              {formatTime(end - start)}
            </Text>

            {(
              [
                ["start", "From", start],
                ["end", "To", end],
              ] as const
            ).map(([which, label, value]) => (
              <View
                key={which}
                className="flex-row items-center justify-between mb-3"
              >
                <Text className="text-muted-foreground text-[13px] leading-[18px] w-10">
                  {label}
                </Text>
                <Text className="text-foreground font-semibold text-[15px] leading-[22px] flex-1 text-center">
                  {formatTime(value)}
                </Text>
                <View className="flex-row gap-1">
                  {STEPS.map((step) => (
                    <TouchableOpacity
                      key={`${which}-${step}`}
                      onPress={() => shift(which, step)}
                      accessibilityLabel={`${label} ${step > 0 ? "add" : "subtract"} ${Math.abs(step)} seconds`}
                      className="size-9 rounded-xs bg-muted border border-border/60 items-center justify-center"
                    >
                      <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                        {step > 0 ? `+${step}` : step}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}

            <TouchableOpacity
              onPress={onSetEndHere}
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

            {/* The buttons come before the note: the note opens the keyboard, and
              the row must stay where a finger reaches it. */}
            <View className="flex-row gap-2 mt-4">
              <TouchableOpacity
                onPress={onClose}
                className="flex-1 h-11 rounded-xl border border-border items-center justify-center"
              >
                <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  onSave(start, end, note.trim());
                  setNote("");
                }}
                className="flex-1 h-11 rounded-xl bg-primary items-center justify-center"
              >
                <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
                  Save
                </Text>
              </TouchableOpacity>
            </View>

            <BottomSheetTextInput
              value={note}
              onChangeText={setNote}
              placeholder="What happens here?"
              placeholderTextColor="#A1A1AA"
              multiline
              className="mt-4 bg-muted border border-border/60 rounded-xl px-3 py-2 text-foreground min-h-24"
              style={{ textAlignVertical: "top" }}
              accessibilityLabel="Highlight note"
            />
          </ScrollView>
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

HighlightSheet.displayName = "HighlightSheet";

export default HighlightSheet;
