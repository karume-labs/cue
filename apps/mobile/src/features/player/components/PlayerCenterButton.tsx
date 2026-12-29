import { Pause, Play, RotateCcw } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";

interface PlayerCenterButtonProps {
  controls: PlayerControlsProps;
  showControls: boolean;
}

export const PlayerCenterButton: React.FC<PlayerCenterButtonProps> = ({
  controls,
  showControls,
}) => {
  const { ended, isPlaying, onReplay, onPlayPause, onControlsInteract } =
    controls;

  return (
    /* Centre Play/Pause */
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
  );
};
