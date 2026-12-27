import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  X,
} from "lucide-react-native";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import {
  BACKGROUND_OPACITIES,
  SUBTITLE_COLORS,
} from "@/features/settings/components/SubtitlePreferencesSheet";
import { BORDER, POPOVER } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { findActiveCue, type SubtitleCue } from "@/lib/subtitles";
import type { PhotoSubtitleOptions } from "@/services/clips/ClipService";

interface PhotoSheetProps {
  /** The moment the photo is taken from. */
  frameTime: number;
  cues: SubtitleCue[];
  initialFontSize: number;
  initialColor: string;
  initialPosition: number;
  initialBackgroundOpacity: number;
  exporting?: boolean;
  message?: string | null;
  onSave: (options: PhotoSubtitleOptions) => void;
  onClose: () => void;
}

const STEP_SECONDS = 0.5;
const MAX_OFFSET = 8;

const roundOffset = (value: number) =>
  Math.round(value / STEP_SECONDS) * STEP_SECONDS;

const rgba = (opacity: number) =>
  `rgba(0, 0, 0, ${Math.max(0, Math.min(1, opacity))})`;

// The photo editor: one frame from the player, its subtitle lines picked and
// styled, then saved as a photo with the Cue and Karume Labs logos. The sheet
// sits over the player, so the frame stays visible behind it.
const PhotoSheet = ({
  frameTime,
  cues,
  initialFontSize,
  initialColor,
  initialPosition,
  initialBackgroundOpacity,
  exporting = false,
  message,
  onSave,
  onClose,
}: PhotoSheetProps) => {
  const overlayId = useId();
  const sheetBottom = useBottomInset();
  const sheetRef = useRef<BottomSheetModal>(null);
  const [fontSize, setFontSize] = useState(initialFontSize);
  const [color, setColor] = useState(initialColor);
  const [position, setPosition] = useState(initialPosition);
  const [backgroundOpacity, setBackgroundOpacity] = useState(
    initialBackgroundOpacity,
  );
  // How far from the frame the subtitle picker looks, in seconds.
  const [offset, setOffset] = useState(0);
  // Cue index -> text, for the lines that go on the photo. The line at the
  // frame starts in; the user adds or removes lines from there.
  const [included, setIncluded] = useState<Record<number, string>>(() => {
    const first = findActiveCue(cues, frameTime, 0);
    return first ? { [first.index]: first.text } : {};
  });

  useEffect(() => {
    sheetRef.current?.present();
    return () => setOverlayOpen(overlayId, false);
  }, [overlayId]);

  const snapPoints = useMemo(() => ["82%"], []);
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

  const targetTime = frameTime + offset;
  const activeCue = useMemo(
    () => findActiveCue(cues, targetTime, 0),
    [cues, targetTime],
  );
  const selectedLines = useMemo(
    () =>
      Object.keys(included)
        .map(Number)
        .sort((a, b) => a - b)
        .map((index) => included[index])
        .filter(Boolean),
    [included],
  );

  const shiftOffset = (delta: number) => {
    setOffset((prev) => {
      const next = roundOffset(
        Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, prev + delta)),
      );
      return next;
    });
  };

  // Jump to the previous or the next subtitle line around the frame.
  const jumpLine = (direction: 1 | -1) => {
    if (cues.length === 0) return;
    const cue =
      direction > 0
        ? cues.find((item) => item.start > targetTime + 0.05)
        : [...cues].reverse().find((item) => item.start < targetTime - 0.05);
    if (!cue) return;
    const middle = cue.start + Math.min(0.3, (cue.end - cue.start) / 2);
    const next = roundOffset(
      Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, middle - frameTime)),
    );
    setOffset(next);
  };

  const toggleCue = (cue: SubtitleCue) => {
    setIncluded((prev) => {
      const next = { ...prev };
      if (next[cue.index] != null) delete next[cue.index];
      else next[cue.index] = cue.text;
      return next;
    });
  };

  const activeIncluded = activeCue != null && included[activeCue.index] != null;

  return (
    <BottomSheetModal
      ref={sheetRef}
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
      <View style={{ flex: 1, paddingBottom: sheetBottom }}>
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-center justify-between mb-1">
            <View className="flex-row items-center gap-2">
              <Icon as={Camera} size={18} className="text-foreground" />
              <Text className="text-[22px] leading-[28px] font-bold text-foreground">
                Photo
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                sheetRef.current?.dismiss();
              }}
              accessibilityRole="button"
              accessibilityLabel="Close the photo editor"
              className="size-9 items-center justify-center rounded-xs bg-muted"
            >
              <Icon as={X} size={16} className="text-foreground" />
            </TouchableOpacity>
          </View>
          <Text className="text-[13px] leading-[18px] text-muted-foreground mb-4">
            From the frame at {formatTime(frameTime)}. The Cue and Karume Labs
            logos are added for you.
          </Text>

          {/* Subtitle lines around the frame */}
          <Section label="Subtitle line">
            {cues.length === 0 ? (
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                No subtitle track is on. The photo saves without a subtitle.
              </Text>
            ) : (
              <>
                <View className="flex-row items-center justify-between mb-2">
                  <TouchableOpacity
                    onPress={() => shiftOffset(-STEP_SECONDS)}
                    disabled={offset <= -MAX_OFFSET}
                    accessibilityLabel={`Look ${STEP_SECONDS} seconds back`}
                    className={`h-9 px-3 rounded-xs items-center justify-center ${offset <= -MAX_OFFSET ? "bg-muted/40" : "bg-muted border border-border/60"}`}
                  >
                    <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                      −{STEP_SECONDS}s
                    </Text>
                  </TouchableOpacity>
                  <View className="items-center">
                    <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                      {formatTime(Math.max(0, targetTime))}
                    </Text>
                    <Text className="text-muted-foreground text-[12px] leading-[16px]">
                      {offset === 0
                        ? "At the frame"
                        : `${offset > 0 ? "+" : ""}${offset.toFixed(1)}s from the frame`}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => shiftOffset(STEP_SECONDS)}
                    disabled={offset >= MAX_OFFSET}
                    accessibilityLabel={`Look ${STEP_SECONDS} seconds forward`}
                    className={`h-9 px-3 rounded-xs items-center justify-center ${offset >= MAX_OFFSET ? "bg-muted/40" : "bg-muted border border-border/60"}`}
                  >
                    <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                      +{STEP_SECONDS}s
                    </Text>
                  </TouchableOpacity>
                </View>

                <View className="rounded-md border border-border/60 bg-muted/40 p-3 min-h-16 justify-center">
                  <Text className="text-foreground text-[15px] leading-[22px] text-center">
                    {activeCue
                      ? activeCue.text
                      : "No subtitle line at this moment."}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2 mt-2">
                  <TouchableOpacity
                    onPress={() => jumpLine(-1)}
                    accessibilityLabel="Previous subtitle line"
                    className="flex-1 h-10 rounded-md bg-muted border border-border/60 items-center justify-center"
                  >
                    <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                      Previous line
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setOffset(0)}
                    accessibilityLabel="Back to the frame"
                    className="h-10 px-3 rounded-md bg-muted border border-border/60 items-center justify-center"
                  >
                    <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                      Frame
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => jumpLine(1)}
                    accessibilityLabel="Next subtitle line"
                    className="flex-1 h-10 rounded-md bg-muted border border-border/60 items-center justify-center"
                  >
                    <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
                      Next line
                    </Text>
                  </TouchableOpacity>
                </View>

                {activeCue && (
                  <TouchableOpacity
                    onPress={() => toggleCue(activeCue)}
                    accessibilityLabel={
                      activeIncluded
                        ? "Remove this line from the photo"
                        : "Add this line to the photo"
                    }
                    className={`h-11 rounded-md mt-2 flex-row items-center justify-center gap-2 border ${activeIncluded ? "bg-muted border-primary" : "bg-primary border-primary"}`}
                  >
                    <Icon
                      as={activeIncluded ? X : Plus}
                      size={15}
                      className={
                        activeIncluded
                          ? "text-foreground"
                          : "text-primary-foreground"
                      }
                    />
                    <Text
                      className={`text-[15px] leading-[22px] font-semibold ${activeIncluded ? "text-foreground" : "text-primary-foreground"}`}
                    >
                      {activeIncluded ? "Remove from photo" : "Add to photo"}
                    </Text>
                  </TouchableOpacity>
                )}

                {selectedLines.length > 0 && (
                  <View className="mt-3">
                    <Text className="text-muted-foreground text-[12px] leading-[16px] uppercase tracking-wider mb-2">
                      On the photo · {selectedLines.length}
                    </Text>
                    {Object.keys(included)
                      .map(Number)
                      .sort((a, b) => a - b)
                      .map((index) => (
                        <TouchableOpacity
                          key={index}
                          onPress={() => {
                            setIncluded((prev) => {
                              const next = { ...prev };
                              delete next[index];
                              return next;
                            });
                          }}
                          accessibilityLabel={`Remove line ${included[index]}`}
                          className="flex-row items-center gap-2 rounded-md border border-border/60 bg-card px-3 py-2 mb-1.5"
                        >
                          <Icon as={Check} size={14} className="text-primary" />
                          <Text
                            numberOfLines={2}
                            className="flex-1 text-foreground text-[13px] leading-[18px]"
                          >
                            {included[index]}
                          </Text>
                          <Icon
                            as={X}
                            size={14}
                            className="text-muted-foreground"
                          />
                        </TouchableOpacity>
                      ))}
                  </View>
                )}
              </>
            )}
          </Section>

          {/* Font size */}
          <Section label="Subtitle size">
            <View className="flex-row items-center justify-between bg-muted/30 p-3 rounded-md">
              <HelpTouchable
                help={HELP.photoSmaller}
                onPress={() => setFontSize((value) => Math.max(12, value - 2))}
                disabled={fontSize <= 12}
                accessibilityLabel="Smaller subtitle"
                className={`size-11 rounded-md border items-center justify-center ${fontSize <= 12 ? "border-border/30 bg-muted/30" : "border-border/60 bg-card"}`}
              >
                <Icon as={Minus} size={18} className="text-foreground" />
              </HelpTouchable>
              <Text className="text-2xl font-bold text-foreground">
                {fontSize}px
              </Text>
              <HelpTouchable
                help={HELP.photoBigger}
                onPress={() => setFontSize((value) => Math.min(48, value + 2))}
                disabled={fontSize >= 48}
                accessibilityLabel="Bigger subtitle"
                className={`size-11 rounded-md border items-center justify-center ${fontSize >= 48 ? "border-border/30 bg-muted/30" : "border-border/60 bg-card"}`}
              >
                <Icon as={Plus} size={18} className="text-foreground" />
              </HelpTouchable>
            </View>
          </Section>

          {/* Colour */}
          <Section label="Subtitle colour">
            <View className="flex-row flex-wrap gap-2">
              {SUBTITLE_COLORS.map((item) => {
                const selected = color.toUpperCase() === item.hex.toUpperCase();
                return (
                  <TouchableOpacity
                    key={item.hex}
                    onPress={() => setColor(item.hex)}
                    accessibilityLabel={`Subtitle colour ${item.name}`}
                    activeOpacity={0.7}
                    className={`min-h-9 flex-row items-center gap-2 rounded-xs border px-3 ${selected ? "border-primary bg-primary/10" : "border-border/60 bg-card"}`}
                  >
                    <View
                      style={{ backgroundColor: item.hex }}
                      className="size-4 rounded-xs border border-border/50"
                    />
                    <Text
                      className={`text-[13px] leading-[18px] ${selected ? "text-foreground font-semibold" : "text-muted-foreground"}`}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Section>

          {/* Background */}
          <Section label="Line background">
            <View className="flex-row flex-wrap gap-2">
              {BACKGROUND_OPACITIES.map((item) => {
                const selected =
                  Math.abs(backgroundOpacity - item.value) < 0.01;
                return (
                  <TouchableOpacity
                    key={item.label}
                    onPress={() => setBackgroundOpacity(item.value)}
                    accessibilityLabel={`Background ${item.label}`}
                    activeOpacity={0.7}
                    className={`min-h-9 px-3 justify-center rounded-xs border ${selected ? "bg-primary border-primary" : "bg-card border-border/60"}`}
                  >
                    <Text
                      className={`text-[13px] leading-[18px] font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Section>

          {/* Position */}
          <Section label="Subtitle position">
            <View className="flex-row items-center justify-between bg-muted/30 p-3 rounded-md">
              <HelpTouchable
                help={HELP.photoMoveDown}
                onPress={() => setPosition((value) => Math.max(2, value - 5))}
                disabled={position <= 2}
                accessibilityLabel="Move subtitles down"
                className={`size-11 rounded-md border items-center justify-center ${position <= 2 ? "border-border/30 bg-muted/30" : "border-border/60 bg-card"}`}
              >
                <Icon as={ChevronDown} size={18} className="text-foreground" />
              </HelpTouchable>
              <View className="items-center">
                <Text className="text-2xl font-bold text-foreground">
                  {position}%
                </Text>
                <Text className="text-muted-foreground text-[13px] leading-[18px]">
                  From the bottom
                </Text>
              </View>
              <HelpTouchable
                help={HELP.photoMoveUp}
                onPress={() => setPosition((value) => Math.min(80, value + 5))}
                disabled={position >= 80}
                accessibilityLabel="Move subtitles up"
                className={`size-11 rounded-md border items-center justify-center ${position >= 80 ? "border-border/30 bg-muted/30" : "border-border/60 bg-card"}`}
              >
                <Icon as={ChevronUp} size={18} className="text-foreground" />
              </HelpTouchable>
            </View>
          </Section>

          {/* Preview */}
          <View className="rounded-md border border-border/50 bg-muted/30 p-4 items-center justify-center min-h-20 mb-4">
            {selectedLines.length > 0 ? (
              <Text
                style={{
                  fontSize: Math.min(fontSize, 26),
                  color,
                  fontWeight: "500",
                  textAlign: "center",
                  backgroundColor: rgba(backgroundOpacity),
                  borderRadius: 6,
                  overflow: "hidden",
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                }}
              >
                {selectedLines.join("\n")}
              </Text>
            ) : (
              <Text className="text-muted-foreground text-[13px] leading-[18px]">
                No subtitle lines on the photo
              </Text>
            )}
          </View>

          {message && (
            <Text
              className="text-muted-foreground text-[13px] leading-[18px] mb-3 text-center"
              accessibilityLiveRegion="polite"
            >
              {message}
            </Text>
          )}
        </BottomSheetScrollView>
        <View className="border-t border-border/40 px-5 pt-3">
          <Button
            onPress={() =>
              onSave({
                lines: selectedLines,
                fontSize,
                color,
                backgroundOpacity,
                position,
              })
            }
            loading={exporting}
            disabled={exporting}
            accessibilityLabel="Save the photo"
            className="min-h-12 rounded-md"
          >
            <Text className="text-[16px] leading-[22px] font-bold">
              Save photo
            </Text>
          </Button>
        </View>
      </View>
    </BottomSheetModal>
  );
};

const Section = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <View className="mb-4">
    <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
      {label}
    </Text>
    {children}
  </View>
);

PhotoSheet.displayName = "PhotoSheet";

export default PhotoSheet;
