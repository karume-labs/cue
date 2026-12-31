import { View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import { PlayerScrubPreview } from "@/features/player/components/PlayerScrubPreview";
import { PlayerSeekBadges } from "@/features/player/components/PlayerSeekBadges";
import { PlayerSeekTrack } from "@/features/player/components/PlayerSeekTrack";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";
import type { usePlayerScrubState } from "@/features/player/hooks/use-player-scrub-state";
import type { usePreciseSeek } from "@/features/player/hooks/use-precise-seek";
import { useSeekBarGesture } from "@/features/player/hooks/use-seek-bar-gesture";
import { formatTime } from "@/lib/format";

interface PlayerSeekBarProps {
  controls: PlayerControlsProps;
  scrub: ReturnType<typeof usePlayerScrubState>;
  precise: ReturnType<typeof usePreciseSeek>;
}

export const PlayerSeekBar: React.FC<PlayerSeekBarProps> = ({
  controls,
  scrub,
  precise,
}) => {
  const gesture = useSeekBarGesture({ scrub, precise, span: scrub.span });
  const stepAccessible = (delta: number) => {
    const next = Math.max(
      0,
      Math.min(scrub.span, controls.currentTime + delta),
    );
    controls.onSeek(next);
    controls.onControlsInteract();
  };
  return (
    <GestureDetector gesture={gesture}>
      <View
        className="relative"
        style={{ height: 40 }}
        collapsable={false}
        onLayout={(event) =>
          scrub.setTrackWidth(event.nativeEvent.layout.width)
        }
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Seek bar"
        accessibilityValue={{
          min: 0,
          max: Math.round(scrub.span),
          now: Math.round(controls.currentTime),
          text: formatTime(controls.currentTime),
        }}
        accessibilityActions={[
          { name: "increment", label: "Forward 10 seconds" },
          { name: "decrement", label: "Backward 10 seconds" },
        ]}
        onAccessibilityAction={(event) => {
          const action = event.nativeEvent.actionName;
          if (action === "increment") stepAccessible(10);
          else if (action === "decrement") stepAccessible(-10);
        }}
      >
        <PlayerSeekTrack
          scrub={scrub}
          playableDuration={controls.playableDuration}
        />

        <PlayerScrubPreview scrub={scrub} />

        <PlayerSeekBadges controls={controls} scrub={scrub} />
      </View>
    </GestureDetector>
  );
};
