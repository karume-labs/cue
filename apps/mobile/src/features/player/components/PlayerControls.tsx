import Slider from "@react-native-community/slider";
import * as Haptics from "expo-haptics";
import {
  Cast,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Hand,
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
  ActivityIndicator,
  Animated,
  Image,
  Platform,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import type { SeekDirection } from "@/features/player/hooks/useSeekGestures";
import type { TimelineMark } from "@/features/player/lib/timelineMarks";
import { ORCHID, PRIMARY } from "@/lib/colors";
import { formatTime } from "@/lib/format";
import { thumbnailAt } from "@/services/media/thumbnails";
import SeekPill from "./SeekPill";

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
  /** Clips drawn on the seek bar. */
  marks?: TimelineMark[];
  /** True when taps and gestures are locked. */
  locked?: boolean;
  onToggleLock?: () => void;
  /** The video being played, so a scrub can show a still from it. */
  thumbnailSource?: string | null;
  onControlsInteract: () => void;
  /** Target time of the current double-tap or hold seek, for the badge. */
  seekTarget?: number | null;
  seekDelta?: number;
  seekDirection?: SeekDirection;
  seekPillAnim?: Animated.Value;
  seekPillProgress?: Animated.Value;
}

// Preview chip that follows the finger on the seek bar. Compact, with a border
// and a shadow so it reads over any video.
const PREVIEW_WIDTH = 120;
// Fixed slot width for the compact seek badge above the timeline.
const SEEK_BADGE_WIDTH = 92;
// A scrub near a clip slides onto it: how close, in pixels.
const SNAP_PX = 18;

// The four zones of the top bar and the bottom bar use the same face, so a
// theme change cannot make one icon look different from the next.
const BUTTON_BASE =
  "rounded-md bg-black/40 items-center justify-center border border-white/10";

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
  seekTarget,
  seekDelta = 0,
  seekDirection = "forward",
  seekPillAnim,
  seekPillProgress,
}) => {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const insets = useSafeAreaInsets();
  const [showRemaining, setShowRemaining] = useState(true);
  // The seek bar only reports a drag position here; the video moves on release.
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);
  // A still of the frame under the finger. The scrub preview asks for its
  // frame at once (no wait), and the newest request wins: an older answer that
  // comes in late is dropped. Until the frame arrives the preview box shows a
  // skeleton, so the user knows a preview is on the way.
  const [thumb, setThumb] = useState<string | null>(null);
  const [thumbLoading, setThumbLoading] = useState(false);
  const thumbRequestRef = useRef(0);

  useEffect(() => {
    if (!scrubbing) {
      thumbRequestRef.current += 1;
      setThumb(null);
      setThumbLoading(false);
      return;
    }
    const requestId = ++thumbRequestRef.current;
    let alive = true;
    setThumb(null);
    setThumbLoading(true);
    thumbnailAt({
      sourceUri: thumbnailSource,
      seconds: scrubTime,
    })
      .then((uri) => {
        if (!alive || requestId !== thumbRequestRef.current) return;
        setThumb(uri);
        setThumbLoading(false);
      })
      .catch(() => {
        if (!alive || requestId !== thumbRequestRef.current) return;
        setThumbLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [scrubbing, scrubTime, thumbnailSource]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: showControls ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [showControls, fadeAnim]);

  const span = duration > 0 ? duration : 1;
  // The slider track is inset by its thumb radius on each end, while the
  // progress bars span the full box. Marks use the same inset so they line up
  // with the track and the time they belong to.
  const trackInset = 10;
  const trackLength = Math.max(1, trackWidth - trackInset * 2);
  const previewTime = scrubbing ? scrubTime : currentTime;
  const previewWidth = Math.min(PREVIEW_WIDTH, trackWidth || PREVIEW_WIDTH);
  const previewLeft = Math.max(
    0,
    Math.min(
      (previewTime / span) * trackWidth - previewWidth / 2,
      Math.max(0, trackWidth - previewWidth),
    ),
  );
  // The seek badge rides on the timeline directly above its target time,
  // clamped inside the track so it never leaves the screen at the ends.
  const seekBadgeLeft =
    seekTarget != null && trackWidth > 0
      ? Math.max(
          0,
          Math.min(
            trackWidth - SEEK_BADGE_WIDTH,
            trackInset +
              (Math.min(Math.max(seekTarget, 0), span) / span) * trackLength -
              SEEK_BADGE_WIDTH / 2,
          ),
        )
      : 0;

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
          <HelpTouchable
            onPress={onBack}
            help={HELP.playerBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            className={`${BUTTON_BASE} size-10`}
          >
            <Icon as={ChevronLeft} size={20} className="text-white" />
          </HelpTouchable>
        </View>
        <Text
          className="text-white font-bold text-[17px] leading-[22px] flex-1 text-center mx-3"
          numberOfLines={1}
          ellipsizeMode="tail"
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
            <HelpTouchable
              onPress={() => {
                onOpenCast?.();
                onControlsInteract();
              }}
              help={HELP.playerCast}
              accessibilityRole="button"
              accessibilityLabel="Cast to a TV"
              className={`${BUTTON_BASE} size-10`}
            >
              <Icon as={Cast} size={20} className="text-white" />
            </HelpTouchable>
          )}
          {onPip && Platform.OS === "android" && (
            <HelpTouchable
              onPress={onPip}
              help={HELP.playerPip}
              accessibilityRole="button"
              accessibilityLabel="Picture in picture"
              className={`${BUTTON_BASE} size-10`}
            >
              <Icon as={PictureInPicture2} size={20} className="text-white" />
            </HelpTouchable>
          )}
          {!ended && (
            <HelpTouchable
              onPress={onCycleRate}
              help={HELP.playerSpeed(rate)}
              accessibilityRole="button"
              accessibilityLabel={`Playback speed ${rate} times`}
              className={`${BUTTON_BASE} h-10 px-3 flex-row gap-1.5`}
            >
              <Icon as={Gauge} size={16} className="text-white" />
              <Text className="text-white font-semibold text-[13px] leading-[18px]">
                {rate}x
              </Text>
            </HelpTouchable>
          )}
          {onOpenEpisodes && !ended && (
            <HelpTouchable
              onPress={onOpenEpisodes}
              help={HELP.playerEpisodes}
              accessibilityRole="button"
              accessibilityLabel="Episodes"
              className={`${BUTTON_BASE} size-10`}
            >
              <Icon as={ListVideo} size={20} className="text-white" />
            </HelpTouchable>
          )}
          {onToggleLock && (
            <HelpTouchable
              onPress={onToggleLock}
              help={HELP.playerLock(locked)}
              accessibilityRole="button"
              accessibilityLabel={
                locked ? "Unlock taps and gestures" : "Lock taps and gestures"
              }
              accessibilityState={locked ? { selected: true } : {}}
              className={`size-10 rounded-md items-center justify-center border ${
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
            </HelpTouchable>
          )}
          {onClip && !ended && (
            <HelpTouchable
              onPress={onClip}
              help={HELP.playerClip}
              accessibilityRole="button"
              accessibilityLabel="Clip this moment"
              className={`${BUTTON_BASE} size-10`}
            >
              <Icon as={Scissors} size={18} className="text-white" />
            </HelpTouchable>
          )}
          {onToggleResize && (
            <HelpTouchable
              onPress={onToggleResize}
              help={HELP.playerFit(isFill)}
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
            </HelpTouchable>
          )}
          <HelpTouchable
            onPress={onOpenSubtitles}
            help={HELP.playerSubtitles}
            accessibilityRole="button"
            accessibilityLabel="Subtitles"
            className={`${BUTTON_BASE} size-10`}
          >
            <Icon as={Subtitles} size={20} className="text-white" />
          </HelpTouchable>
        </View>
      </View>

      {/* Centre Play/Pause */}
      <View
        className="flex-1 items-center justify-center"
        pointerEvents={showControls ? "box-none" : "none"}
      >
        {ended ? (
          <HelpTouchable
            onPress={() => {
              onReplay();
              onControlsInteract();
            }}
            help={HELP.playerReplay}
            disabled={!showControls}
            accessibilityRole="button"
            accessibilityLabel="Watch again"
            className="size-20 rounded-md bg-black/50 items-center justify-center border border-white/20"
          >
            <Icon as={RotateCcw} size={32} className="text-white" />
          </HelpTouchable>
        ) : (
          <HelpTouchable
            onPress={() => {
              onPlayPause();
              // A button press acts and keeps the controls up.
              onControlsInteract();
            }}
            help={HELP.playerPlayPause(isPlaying)}
            disabled={!showControls}
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? "Pause" : "Play"}
            className="size-20 rounded-md bg-black/50 items-center justify-center border border-white/20"
          >
            <Icon
              as={isPlaying ? Pause : Play}
              size={36}
              className="text-white fill-white"
              style={isPlaying ? {} : { marginLeft: 6 }}
            />
          </HelpTouchable>
        )}
      </View>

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
          {/* Previous and next clip, when this episode has any. */}
          {marks.length > 0 && (
            <View className="flex-row items-center gap-2">
              <HelpTouchable
                onPress={() => jumpToMark("prev")}
                help={HELP.playerPrevClip}
                accessibilityRole="button"
                accessibilityLabel="Previous clip"
                className={`${BUTTON_BASE} size-8`}
              >
                <Icon as={ChevronLeft} size={16} className="text-white" />
              </HelpTouchable>
              <HelpTouchable
                onPress={() => jumpToMark("next")}
                help={HELP.playerNextClip}
                accessibilityRole="button"
                accessibilityLabel="Next clip"
                className={`${BUTTON_BASE} size-8`}
              >
                <Icon as={ChevronRight} size={16} className="text-white" />
              </HelpTouchable>
            </View>
          )}
          <HelpTouchable
            onPress={() => setShowRemaining((prev) => !prev)}
            help={HELP.playerTime(showRemaining)}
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
          </HelpTouchable>
        </View>
        <View
          className="relative"
          style={{ height: 40 }}
          onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
        >
          {/* Lighter remaining bar (full width) */}
          <View
            className="absolute rounded-md"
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
            className="absolute rounded-md bg-white/25"
            style={{
              left: 0,
              top: 18,
              height: 4,
              width: `${Math.min(100, (playableDuration / span) * 100)}%`,
            }}
          />

          {/* Clips above the bar, in the clip colour. */}
          {trackWidth > 0 && marks.length > 0 && (
            <View
              pointerEvents="none"
              style={{ position: "absolute", left: 0, right: 0, top: 0 }}
            >
              {marks.map((mark) => {
                const left = Math.max(
                  trackInset,
                  Math.min(
                    trackInset + trackLength,
                    trackInset + (mark.start / span) * trackLength,
                  ),
                );
                const width = Math.max(
                  3,
                  Math.min(
                    trackInset + trackLength - left,
                    ((mark.end - mark.start) / span) * trackLength,
                  ),
                );
                return (
                  <View
                    key={`${mark.start}-${mark.end}`}
                    style={{
                      position: "absolute",
                      left,
                      top: 12,
                      width,
                      height: 3,
                      borderRadius: 2,
                      backgroundColor: ORCHID,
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
                {thumb ? (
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
                ) : (
                  <View
                    className="items-center justify-center rounded-md bg-muted"
                    style={{ width: previewWidth - 6, height: 68 }}
                    accessibilityLabel="Loading the scrub preview"
                  >
                    {thumbLoading ? (
                      <ActivityIndicator size="small" color={PRIMARY} />
                    ) : null}
                  </View>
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

          {/* Seek badge: compact delta with an outline countdown, placed on
              the timeline at the target time. */}
          {seekTarget != null && seekPillAnim && seekPillProgress && (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                bottom: 46,
                left: seekBadgeLeft,
                width: SEEK_BADGE_WIDTH,
                alignItems: "center",
                zIndex: 30,
                elevation: 30,
              }}
            >
              <SeekPill
                anim={seekPillAnim}
                progress={seekPillProgress}
                delta={seekDelta}
                direction={seekDirection}
              />
            </View>
          )}
        </View>
      </View>
    </Animated.View>
  );
};

export default PlayerControls;
