import Slider from "@react-native-community/slider";
import * as Haptics from "expo-haptics";
import {
  Cast,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Hand,
  Highlighter,
  ListVideo,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  Scissors,
  Subtitles,
} from "lucide-react-native";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Platform,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { TimelineMark } from "@/features/player/lib/timelineMarks";
import { ORCHID, PRIMARY } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { thumbnailAt } from "@/services/media/thumbnails";

export interface PlayerControlsProps {
  title: string;
  isPlaying: boolean;
  ended: boolean;
  currentTime: number;
  duration: number;
  playableDuration: number;
  showControls: boolean;
  rate: number;
  onPlayPause: () => void;
  onReplay: () => void;
  onCycleRate: () => void;
  onSeek: (time: number) => void;
  onBack: () => void;
  onOpenSubtitles: () => void;
  /** Saves the current moment as a highlight (H1). */
  onHighlight?: () => void;
  /** Starts clip mode at the current position (G1). */
  onClip?: () => void;
  onOpenEpisodes?: () => void;
  onPip?: () => void;
  /** Shows the Cast button. */
  showCast?: boolean;
  /** Opens the app's own device list. */
  onOpenCast?: () => void;
  /** True when the video fills the screen and crops the edges. */
  isFill?: boolean;
  onToggleResize?: () => void;
  /** Clips and highlights drawn on the seek bar. */
  marks?: TimelineMark[];
  /** True when taps and gestures are locked. */
  locked?: boolean;
  onToggleLock?: () => void;
  /** The video being played, so a scrub can show a still from it. */
  thumbnailSource?: string | null;
  onControlsInteract: () => void;
}

// Preview chip that follows the finger on the seek bar. Compact, with a border
// and a shadow so it reads over any video.
const PREVIEW_WIDTH = 120;
// A scrub near a clip or highlight slides onto it: how close, in pixels.
const SNAP_PX = 18;
// How long a long-press label stays on screen.
const TOOLTIP_MS = 1600;

// The four zones of the top bar and the bottom bar use the same face, so a
// theme change cannot make one icon look different from the next.
const BUTTON_BASE =
  "rounded-full bg-black/40 items-center justify-center border border-white/10";

const PlayerControls: React.FC<PlayerControlsProps> = ({
  title,
  isPlaying,
  ended,
  currentTime,
  duration,
  playableDuration,
  showControls,
  rate,
  onPlayPause,
  onReplay,
  onCycleRate,
  onSeek,
  onBack,
  onOpenSubtitles,
  onHighlight,
  onClip,
  onOpenEpisodes,
  onPip,
  showCast = false,
  onOpenCast,
  isFill = false,
  onToggleResize,
  marks = [],
  locked = false,
  onToggleLock,
  thumbnailSource,
  onControlsInteract,
}) => {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const insets = useSafeAreaInsets();
  const [showRemaining, setShowRemaining] = useState(true);
  // The seek bar only reports a drag position here; the video moves on release.
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);
  // Label shown by a long press on an icon-only button.
  const [tip, setTip] = useState<string | null>(null);
  const tipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // A still of the frame under the finger. It arrives after a short pause in
  // the drag, and the decode runs natively, so the bar stays smooth.
  const [thumb, setThumb] = useState<string | null>(null);

  useEffect(() => {
    if (!scrubbing) {
      setThumb(null);
      return;
    }
    let alive = true;
    const timer = setTimeout(async () => {
      const uri = await thumbnailAt({
        sourceUri: thumbnailSource,
        seconds: scrubTime,
      });
      if (alive) setThumb(uri);
    }, 160);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [scrubbing, scrubTime, thumbnailSource]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: showControls ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [showControls, fadeAnim]);

  useEffect(
    () => () => {
      if (tipTimer.current) clearTimeout(tipTimer.current);
    },
    [],
  );

  const showTip = (label: string) => {
    setTip(label);
    if (tipTimer.current) clearTimeout(tipTimer.current);
    // The label is a hint, not a state: it fades away on its own.
    tipTimer.current = setTimeout(() => setTip(null), TOOLTIP_MS);
  };

  const span = duration > 0 ? duration : 1;
  const previewTime = scrubbing ? scrubTime : currentTime;
  const previewWidth = Math.min(PREVIEW_WIDTH, trackWidth || PREVIEW_WIDTH);
  const previewLeft = Math.max(
    0,
    Math.min(
      (previewTime / span) * trackWidth - previewWidth / 2,
      Math.max(0, trackWidth - previewWidth),
    ),
  );

  // Closest mark start to a time, in seconds, or null when nothing is close.
  const snapTarget = (time: number): number | null => {
    if (trackWidth <= 0 || marks.length === 0) return null;
    const secondsPerPixel = span / trackWidth;
    let best: number | null = null;
    let bestDistance = SNAP_PX * secondsPerPixel;
    for (const mark of marks) {
      const distance = Math.abs(mark.start - time);
      if (distance < bestDistance) {
        best = mark.start;
        bestDistance = distance;
      }
    }
    return best;
  };

  const nearestMark = (direction: "prev" | "next"): number | null => {
    if (marks.length === 0) return null;
    const starts = marks
      .map((mark) => mark.start)
      .sort((a, b) => a - b)
      .filter((start, index, list) => index === 0 || list[index - 1] !== start);
    if (direction === "next") {
      // A few seconds of slack so the current mark is skipped, not caught.
      return starts.find((start) => start > currentTime + 2) ?? null;
    }
    const before = starts.filter((start) => start < currentTime - 2);
    return before.length > 0 ? before[before.length - 1] : null;
  };

  const jumpToMark = (direction: "prev" | "next") => {
    const target = nearestMark(direction);
    if (target == null) return;
    Haptics.selectionAsync().catch(() => {});
    onSeek(target);
    onControlsInteract();
  };

  return (
    <Animated.View
      // box-none always: the container itself never takes a tap, so the gesture
      // layer below still sees the picture, while the bars decide for
      // themselves. "none" here also switched the top row off, and a tap aimed
      // at a top-row button then only showed the controls again.
      pointerEvents="box-none"
      style={{ opacity: fadeAnim }}
      className="absolute inset-0 justify-between bg-black/40 z-10"
    >
      {/* Top Bar. It stays tappable while it is faded out, except the back
          button, so a check can press a top-row button in one tap and nobody
          leaves the player by accident. */}
      <View
        className="flex-row items-center justify-between px-6 py-4 bg-black/30"
        style={{ paddingTop: Math.max(insets.top, 16) }}
        pointerEvents="box-none"
      >
        <View pointerEvents={showControls ? "auto" : "none"}>
          <TouchableOpacity
            onPress={onBack}
            onLongPress={() => showTip("Back")}
            accessibilityRole="button"
            accessibilityLabel="Back"
            className={`${BUTTON_BASE} size-10`}
          >
            <Icon as={ChevronLeft} size={20} className="text-white" />
          </TouchableOpacity>
        </View>
        <Text
          className="text-white font-bold text-[22px] leading-[28px] flex-1 text-center mx-4"
          numberOfLines={1}
          pointerEvents="none"
        >
          {title}
        </Text>
        <View
          className="flex-row items-center gap-3"
          pointerEvents={showControls ? "auto" : "none"}
        >
          {showCast && (
            // The device list is the app's own sheet, so the icon is the app's
            // own too: one face for every button in this bar.
            <TouchableOpacity
              onPress={() => {
                onOpenCast?.();
                onControlsInteract();
              }}
              onLongPress={() => showTip("Cast to a TV")}
              accessibilityRole="button"
              accessibilityLabel="Cast to a TV"
              className={`${BUTTON_BASE} size-10`}
            >
              <Icon as={Cast} size={20} className="text-white" />
            </TouchableOpacity>
          )}
          {onPip && Platform.OS === "android" && (
            <TouchableOpacity
              onPress={onPip}
              onLongPress={() => showTip("Picture in picture")}
              accessibilityRole="button"
              accessibilityLabel="Picture in picture"
              className={`${BUTTON_BASE} size-10`}
            >
              <Icon as={PictureInPicture2} size={20} className="text-white" />
            </TouchableOpacity>
          )}
          {!ended && (
            <TouchableOpacity
              onPress={onCycleRate}
              onLongPress={() => showTip("Playback speed")}
              accessibilityRole="button"
              accessibilityLabel={`Playback speed ${rate} times`}
              className={`${BUTTON_BASE} h-10 px-3 flex-row gap-1.5`}
            >
              <Icon as={Gauge} size={16} className="text-white" />
              <Text className="text-white font-semibold text-[13px] leading-[18px]">
                {rate}x
              </Text>
            </TouchableOpacity>
          )}
          {onOpenEpisodes && !ended && (
            <TouchableOpacity
              onPress={onOpenEpisodes}
              onLongPress={() => showTip("Episodes")}
              accessibilityRole="button"
              accessibilityLabel="Episodes"
              className={`${BUTTON_BASE} size-10`}
            >
              <Icon as={ListVideo} size={20} className="text-white" />
            </TouchableOpacity>
          )}
          {onToggleLock && (
            <TouchableOpacity
              onPress={onToggleLock}
              onLongPress={() => showTip(locked ? "Unlock" : "Lock controls")}
              accessibilityRole="button"
              accessibilityLabel={
                locked ? "Unlock taps and gestures" : "Lock taps and gestures"
              }
              accessibilityState={locked ? { selected: true } : {}}
              className={`size-10 rounded-full items-center justify-center border ${
                locked
                  ? "bg-primary/25 border-primary"
                  : "bg-black/40 border-white/10"
              }`}
            >
              <Icon
                as={Hand}
                size={18}
                className={locked ? "text-primary" : "text-white"}
              />
              {locked && (
                <View
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    width: 24,
                    height: 2,
                    borderRadius: 1,
                    backgroundColor: PRIMARY,
                    transform: [{ rotate: "-45deg" }],
                  }}
                />
              )}
            </TouchableOpacity>
          )}
          {onClip && !ended && (
            <TouchableOpacity
              onPress={onClip}
              onLongPress={() => showTip("Make a clip")}
              accessibilityRole="button"
              accessibilityLabel="Clip this moment"
              className={`${BUTTON_BASE} size-10`}
            >
              <Icon as={Scissors} size={18} className="text-white" />
            </TouchableOpacity>
          )}
          {onHighlight && !ended && (
            <TouchableOpacity
              onPress={onHighlight}
              onLongPress={() => showTip("Save a highlight")}
              accessibilityRole="button"
              accessibilityLabel="Save highlight"
              className={`${BUTTON_BASE} size-10`}
            >
              <Icon as={Highlighter} size={20} className="text-white" />
            </TouchableOpacity>
          )}
          {onToggleResize && (
            <TouchableOpacity
              onPress={onToggleResize}
              onLongPress={() =>
                showTip(isFill ? "Fit to screen" : "Fill screen")
              }
              accessibilityRole="button"
              accessibilityLabel={
                isFill ? "Fit video in the screen" : "Fill the screen"
              }
              className={`${BUTTON_BASE} size-10`}
            >
              <Icon
                as={isFill ? Minimize : Maximize}
                size={18}
                className="text-white"
              />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={onOpenSubtitles}
            onLongPress={() => showTip("Subtitles")}
            accessibilityRole="button"
            accessibilityLabel="Subtitles"
            className={`${BUTTON_BASE} size-10`}
          >
            <Icon as={Subtitles} size={20} className="text-white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Centre Play/Pause */}
      <View
        className="flex-1 items-center justify-center"
        pointerEvents={showControls ? "box-none" : "none"}
      >
        {ended ? (
          <TouchableOpacity
            onPress={() => {
              onReplay();
              onControlsInteract();
            }}
            onLongPress={() => showTip("Watch again")}
            disabled={!showControls}
            accessibilityRole="button"
            accessibilityLabel="Watch again"
            className="size-20 rounded-full bg-black/50 items-center justify-center border border-white/20"
          >
            <Icon as={RotateCcw} size={32} className="text-white" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={() => {
              onPlayPause();
              // A button press acts and keeps the controls up.
              onControlsInteract();
            }}
            onLongPress={() => showTip(isPlaying ? "Pause" : "Play")}
            disabled={!showControls}
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? "Pause" : "Play"}
            className="size-20 rounded-full bg-black/50 items-center justify-center border border-white/20"
          >
            <Icon
              as={isPlaying ? Pause : Play}
              size={36}
              className="text-white fill-white"
              style={isPlaying ? {} : { marginLeft: 6 }}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Long-press label for icon-only buttons. */}
      {tip && (
        <View
          pointerEvents="none"
          className="absolute left-0 right-0 items-center"
          style={{ bottom: insets.bottom + 148 }}
        >
          <Text className="rounded-md bg-black/90 px-3 py-1.5 text-[13px] leading-[18px] text-white border border-white/20">
            {tip}
          </Text>
        </View>
      )}

      {/* Bottom Bar */}
      <View
        className="px-8 pb-8 pt-4 bg-black/30"
        style={{ paddingBottom: Math.max(insets.bottom, 24) }}
        pointerEvents={showControls ? "auto" : "none"}
      >
        <View className="flex-row items-center justify-between mb-2 px-1">
          <Text className="text-white font-medium text-[15px] leading-[22px]">
            {formatTime(previewTime)}
          </Text>
          {/* Previous and next clip or highlight, when this episode has any. */}
          {marks.length > 0 && (
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={() => jumpToMark("prev")}
                onLongPress={() => showTip("Previous clip")}
                accessibilityRole="button"
                accessibilityLabel="Previous clip or highlight"
                className={`${BUTTON_BASE} size-8`}
              >
                <Icon as={ChevronLeft} size={16} className="text-white" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => jumpToMark("next")}
                onLongPress={() => showTip("Next clip")}
                accessibilityRole="button"
                accessibilityLabel="Next clip or highlight"
                className={`${BUTTON_BASE} size-8`}
              >
                <Icon as={ChevronRight} size={16} className="text-white" />
              </TouchableOpacity>
            </View>
          )}
          <TouchableOpacity
            onPress={() => setShowRemaining((prev) => !prev)}
            onLongPress={() => showTip("Time left or total time")}
            accessibilityRole="button"
            accessibilityLabel={
              showRemaining ? "Show total time" : "Show time left"
            }
            activeOpacity={0.7}
          >
            <Text className="text-white/60 font-medium text-[15px] leading-[22px]">
              {showRemaining
                ? `-${formatTime(Math.max(0, duration - previewTime))}`
                : formatTime(duration)}
            </Text>
          </TouchableOpacity>
        </View>
        <View
          className="relative"
          style={{ height: 40 }}
          onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
        >
          {/* Lighter remaining bar (full width) */}
          <View
            className="absolute rounded-full"
            style={{
              left: 0,
              top: 18,
              height: 4,
              width: "100%",
              backgroundColor: "rgba(178,62,158,0.25)",
            }}
          />
          {/* Buffered progress (lighter) */}
          <View
            className="absolute rounded-full bg-white/25"
            style={{
              left: 0,
              top: 18,
              height: 4,
              width: `${Math.min(100, (playableDuration / span) * 100)}%`,
            }}
          />

          {/* Clips above the bar, highlights below. Both use logo colours. */}
          {trackWidth > 0 && marks.length > 0 && (
            <View
              pointerEvents="none"
              style={{ position: "absolute", left: 0, right: 0, top: 0 }}
            >
              {marks.map((mark) => {
                const left = Math.max(
                  0,
                  Math.min(trackWidth, (mark.start / span) * trackWidth),
                );
                const width = Math.max(
                  3,
                  Math.min(
                    trackWidth - left,
                    ((mark.end - mark.start) / span) * trackWidth,
                  ),
                );
                const isClip = mark.kind === "clip";
                return (
                  <View
                    key={`${mark.kind}-${mark.start}-${mark.end}`}
                    style={{
                      position: "absolute",
                      left,
                      top: isClip ? 12 : 25,
                      width,
                      height: 3,
                      borderRadius: 2,
                      backgroundColor: isClip ? ORCHID : PRIMARY,
                      opacity: 0.9,
                    }}
                  />
                );
              })}
            </View>
          )}

          {/* Scrub preview: follows the finger, and the video moves on release.
              The time is shown, and the mark it snapped to is named. */}
          {scrubbing && (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                bottom: 46,
                left: previewLeft,
                width: previewWidth,
                alignItems: "center",
              }}
            >
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.25)",
                  backgroundColor: "rgba(0,0,0,0.85)",
                  shadowColor: "#000",
                  shadowOpacity: 0.5,
                  shadowRadius: 6,
                  shadowOffset: { width: 0, height: 3 },
                  elevation: 8,
                }}
              >
                {thumb && (
                  <Image
                    source={{ uri: thumb }}
                    style={{
                      width: previewWidth - 6,
                      height: 68,
                      borderRadius: 6,
                    }}
                    resizeMode="cover"
                    accessibilityLabel={`Preview at ${formatTime(scrubTime)}`}
                  />
                )}
                <Text
                  className={`text-white font-semibold text-[13px] leading-[18px] ${thumb ? "mt-1" : ""}`}
                >
                  {formatTime(scrubTime)}
                </Text>
                {marks.some((mark) => mark.start === scrubTime) && (
                  <Text className="text-white/70 text-[11px] leading-[14px] text-center">
                    Clip marker
                  </Text>
                )}
              </View>
            </View>
          )}

          <Slider
            style={{ width: "100%", height: 40 }}
            minimumValue={0}
            maximumValue={span}
            value={currentTime}
            onSlidingStart={(value) => {
              setScrubTime(value);
              setScrubbing(true);
              onControlsInteract();
            }}
            onValueChange={(value) => {
              // A scrub near a marker slides onto it, like a guide in a design
              // tool, and gives one light tap so the pull is felt.
              const snapped = snapTarget(value);
              if (snapped != null && snapped !== scrubTime) {
                Haptics.selectionAsync().catch(() => {});
                setScrubTime(snapped);
              } else if (snapped == null) {
                setScrubTime(value);
              }
              onControlsInteract();
            }}
            onSlidingComplete={(val) => {
              setScrubbing(false);
              const snapped = snapTarget(val) ?? val;
              onSeek(snapped);
              onControlsInteract();
            }}
            minimumTrackTintColor={PRIMARY} // Lavender
            maximumTrackTintColor="transparent"
            thumbTintColor={PRIMARY}
          />
        </View>
      </View>
    </Animated.View>
  );
};

export default PlayerControls;
