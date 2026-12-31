import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PlayerBottomBar } from "@/features/player/components/PlayerBottomBar";
import { PlayerCenterButton } from "@/features/player/components/PlayerCenterButton";
import { PlayerTopBar } from "@/features/player/components/PlayerTopBar";
import { PreciseSeekFilmstrip } from "@/features/player/components/PreciseSeekFilmstrip";
import { PreciseSeekHint } from "@/features/player/components/PreciseSeekHint";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";
import { usePlayerScrubState } from "@/features/player/hooks/use-player-scrub-state";
import { usePreciseSeek } from "@/features/player/hooks/use-precise-seek";
import { preciseStripHeight } from "@/features/player/lib/precise-seek-math";

export type { PlayerControlsProps } from "@/features/player/components/player-controls-types";

export const PlayerControls: React.FC<PlayerControlsProps> = (props) => {
  const {
    showControls,
    loading = false,
    duration,
    currentTime,
    seekTarget,
    marks = [],
    onSeek,
    onControlsInteract,
    thumbnailSource,
  } = props;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const fallbackShift = useRef(new Animated.Value(0)).current;
  const shift = props.preciseShift ?? fallbackShift;
  const [showRemaining, setShowRemaining] = useState(true);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const stripHeight = preciseStripHeight(height, insets.bottom);
  const scrub = usePlayerScrubState({
    marks,
    duration,
    currentTime,
    seekTarget,
    onSeek,
    onControlsInteract,
    thumbnailSource,
  });
  const precise = usePreciseSeek({
    duration,
    currentTime,
    isPlaying: props.isPlaying,
    ended: props.ended,
    shift,
    stripHeight,
    onSeek,
    onPlayPause: props.onPlayPause,
    onReplay: props.onReplay,
    onControlsInteract,
  });
  const preciseOpen = precise.mode === "open";

  // While the media loads the controls stay on screen but take no touches.
  const locked = props.locked ?? false;
  const visible = showControls || loading || precise.panelVisible;
  const interactive = showControls && !loading && !locked && !preciseOpen;
  const childControls =
    loading || locked || preciseOpen
      ? { ...props, showControls: false }
      : props;
  const hintVisible = scrub.scrubbing && precise.mode === "closed";

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: visible ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [visible, fadeAnim]);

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
      {preciseOpen && (
        <Pressable
          className="absolute inset-0 z-0"
          onPress={precise.playFromSelected}
          accessibilityRole="button"
          accessibilityLabel="Play from selected time"
        />
      )}
      <Animated.View
        className="flex-1"
        pointerEvents="box-none"
        style={{ opacity: preciseOpen ? 0 : 1 }}
      >
        <PlayerTopBar controls={childControls} showControls={interactive} />
        <PlayerCenterButton
          controls={childControls}
          showControls={interactive}
        />
      </Animated.View>
      <Animated.View
        pointerEvents={preciseOpen ? "none" : "box-none"}
        style={{ transform: [{ translateY: shift }] }}
      >
        <PlayerBottomBar
          controls={childControls}
          scrub={scrub}
          precise={precise}
          showRemaining={showRemaining}
          onToggleShowRemaining={() => setShowRemaining((prev) => !prev)}
        />
      </Animated.View>
      <PreciseSeekHint visible={hintVisible} bottom={insets.bottom + 116} />
      {precise.panelVisible && (
        <PreciseSeekFilmstrip
          precise={precise}
          shift={shift}
          marks={marks}
          thumbnailSource={thumbnailSource}
          duration={duration}
          width={width}
          stripHeight={stripHeight}
        />
      )}
    </Animated.View>
  );
};
