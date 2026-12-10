import Slider from "@react-native-community/slider";
import {
  ChevronLeft,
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
import { Animated, Platform, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { TimelineMark } from "@/features/player/lib/timelineMarks";
import { ORCHID, PRIMARY } from "@/lib/colors";
import { formatTime } from "@/lib/format";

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
  /** True when the video fills the screen and crops the edges. */
  isFill?: boolean;
  onToggleResize?: () => void;
  /** Clips and highlights drawn on the seek bar. */
  marks?: TimelineMark[];
  /** True when taps and gestures are locked. */
  locked?: boolean;
  onToggleLock?: () => void;
  onControlsInteract: () => void;
}

// Preview chip that follows the finger on the seek bar. Compact, with a border
// and a shadow so it reads over any video.
const PREVIEW_WIDTH = 120;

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
  isFill = false,
  onToggleResize,
  marks = [],
  locked = false,
  onToggleLock,
  onControlsInteract,
}) => {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const insets = useSafeAreaInsets();
  const [showRemaining, setShowRemaining] = useState(true);
  // The seek bar only reports a drag position here; the video moves on release.
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: showControls ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [showControls, fadeAnim]);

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
            accessibilityLabel="Back"
            className="size-10 rounded-full bg-black/40 items-center justify-center border border-white/10"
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
          {onPip && Platform.OS === "android" && (
            <TouchableOpacity
              onPress={onPip}
              className="size-10 rounded-full bg-black/40 items-center justify-center border border-white/10"
            >
              <Icon as={PictureInPicture2} size={20} className="text-white" />
            </TouchableOpacity>
          )}
          {!ended && (
            <TouchableOpacity
              onPress={onCycleRate}
              className="h-10 px-3 rounded-full bg-black/40 flex-row items-center justify-center gap-1.5 border border-white/10"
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
              className="size-10 rounded-full bg-black/40 items-center justify-center border border-white/10"
            >
              <Icon as={ListVideo} size={20} className="text-white" />
            </TouchableOpacity>
          )}
          {onToggleLock && (
            <TouchableOpacity
              onPress={onToggleLock}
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
              accessibilityLabel="Clip this moment"
              className="size-10 rounded-full bg-black/40 items-center justify-center border border-white/10"
            >
              <Icon as={Scissors} size={18} className="text-white" />
            </TouchableOpacity>
          )}
          {onHighlight && !ended && (
            <TouchableOpacity
              onPress={onHighlight}
              accessibilityLabel="Save highlight"
              className="size-10 rounded-full bg-black/40 items-center justify-center border border-white/10"
            >
              <Icon as={Highlighter} size={20} className="text-white" />
            </TouchableOpacity>
          )}
          {onToggleResize && (
            <TouchableOpacity
              onPress={onToggleResize}
              accessibilityLabel={
                isFill ? "Fit video in the screen" : "Fill the screen"
              }
              className="size-10 rounded-full bg-black/40 items-center justify-center border border-white/10"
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
            className="size-10 rounded-full bg-black/40 items-center justify-center border border-white/10"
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
            onPress={onReplay}
            disabled={!showControls}
            className="size-20 rounded-full bg-black/50 items-center justify-center border border-white/20"
          >
            <Icon as={RotateCcw} size={32} className="text-white" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={onPlayPause}
            disabled={!showControls}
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
          <TouchableOpacity
            onPress={() => setShowRemaining((prev) => !prev)}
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

          {/* Scrub preview: follows the finger, and the video moves on release */}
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
                <Text className="text-white font-semibold text-[13px] leading-[18px]">
                  {formatTime(scrubTime)}
                </Text>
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
              setScrubTime(value);
              onControlsInteract();
            }}
            onSlidingComplete={(val) => {
              setScrubbing(false);
              onSeek(val);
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
