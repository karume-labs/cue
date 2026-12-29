import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";
import { PlayerBottomBar } from "@/features/player/components/PlayerBottomBar";
import { PlayerCenterButton } from "@/features/player/components/PlayerCenterButton";
import { PlayerTopBar } from "@/features/player/components/PlayerTopBar";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";
import { usePlayerScrubState } from "@/features/player/hooks/use-player-scrub-state";

export type { PlayerControlsProps } from "@/features/player/components/player-controls-types";

export const PlayerControls: React.FC<PlayerControlsProps> = (props) => {
  const {
    showControls,
    duration,
    currentTime,
    seekTarget,
    marks = [],
    onSeek,
    onControlsInteract,
    thumbnailSource,
  } = props;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [showRemaining, setShowRemaining] = useState(true);
  const scrub = usePlayerScrubState({
    marks,
    duration,
    currentTime,
    seekTarget,
    onSeek,
    onControlsInteract,
    thumbnailSource,
  });

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: showControls ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [showControls, fadeAnim]);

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
      <PlayerTopBar controls={props} showControls={showControls} />
      <PlayerCenterButton controls={props} showControls={showControls} />
      <PlayerBottomBar
        controls={props}
        scrub={scrub}
        showRemaining={showRemaining}
        onToggleShowRemaining={() => setShowRemaining((prev) => !prev)}
      />
    </Animated.View>
  );
};
