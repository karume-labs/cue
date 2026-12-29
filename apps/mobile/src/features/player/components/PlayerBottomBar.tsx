import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PlayerSeekBar } from "@/features/player/components/PlayerSeekBar";
import { PlayerTimeRow } from "@/features/player/components/PlayerTimeRow";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";
import type { usePlayerScrubState } from "@/features/player/hooks/use-player-scrub-state";

interface PlayerBottomBarProps {
  controls: PlayerControlsProps;
  scrub: ReturnType<typeof usePlayerScrubState>;
  showRemaining: boolean;
  onToggleShowRemaining: () => void;
}

export const PlayerBottomBar: React.FC<PlayerBottomBarProps> = ({
  controls,
  scrub,
  showRemaining,
  onToggleShowRemaining,
}) => {
  const insets = useSafeAreaInsets();

  return (
    /* Bottom Bar */
    <View
      className="px-8 pb-8 pt-4 bg-black/30"
      style={{ paddingBottom: Math.max(insets.bottom, 24) }}
      pointerEvents={controls.showControls ? "auto" : "none"}
    >
      <PlayerTimeRow
        controls={controls}
        scrub={scrub}
        showRemaining={showRemaining}
        onToggleShowRemaining={onToggleShowRemaining}
      />
      <PlayerSeekBar controls={controls} scrub={scrub} />
    </View>
  );
};
