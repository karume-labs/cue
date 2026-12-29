import Slider from "@react-native-community/slider";
import { View } from "react-native";
import { PlayerScrubPreview } from "@/features/player/components/PlayerScrubPreview";
import { PlayerSeekBadges } from "@/features/player/components/PlayerSeekBadges";
import { PlayerSeekTrack } from "@/features/player/components/PlayerSeekTrack";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";
import type { usePlayerScrubState } from "@/features/player/hooks/use-player-scrub-state";
import { PRIMARY } from "@/lib/colors";

interface PlayerSeekBarProps {
  controls: PlayerControlsProps;
  scrub: ReturnType<typeof usePlayerScrubState>;
}

export const PlayerSeekBar: React.FC<PlayerSeekBarProps> = ({
  controls,
  scrub,
}) => (
  <View
    className="relative"
    style={{ height: 40 }}
    onLayout={(event) => scrub.setTrackWidth(event.nativeEvent.layout.width)}
  >
    <PlayerSeekTrack
      scrub={scrub}
      playableDuration={controls.playableDuration}
    />

    <PlayerScrubPreview scrub={scrub} />

    <Slider
      style={{ width: "100%", height: 40 }}
      minimumValue={0}
      maximumValue={scrub.span}
      value={controls.currentTime}
      onSlidingStart={scrub.onSlidingStart}
      onValueChange={scrub.onValueChange}
      onSlidingComplete={scrub.onSlidingComplete}
      minimumTrackTintColor={PRIMARY} // Lavender
      maximumTrackTintColor="transparent"
      thumbTintColor={scrub.scrubbing ? "transparent" : PRIMARY}
    />

    <PlayerSeekBadges controls={controls} scrub={scrub} />
  </View>
);
