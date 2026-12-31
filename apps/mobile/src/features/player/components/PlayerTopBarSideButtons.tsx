import {
  Clapperboard,
  Maximize,
  Minimize,
  Pin,
  Subtitles,
} from "lucide-react-native";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { BUTTON_BASE } from "@/features/player/components/player-controls-styles";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";

interface PlayerTopBarSideButtonsProps {
  controls: PlayerControlsProps;
}

export const PlayerTopBarSideButtons: React.FC<
  PlayerTopBarSideButtonsProps
> = ({ controls }) => {
  const {
    onMoment,
    ended,
    onToggleResize,
    isFill = false,
    onOpenSubtitles,
    onOpenReels,
    onControlsInteract,
    locked = false,
  } = controls;

  return (
    <>
      {onMoment && !ended && (
        <HelpTouchable
          disabled={locked}
          onPress={onMoment}
          help={HELP.playerMoment}
          accessibilityRole="button"
          accessibilityLabel="Mark this moment"
          className={`${BUTTON_BASE} size-10`}
        >
          <Icon as={Pin} size={18} className="text-white" />
        </HelpTouchable>
      )}
      {onToggleResize && (
        <HelpTouchable
          disabled={locked}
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
        disabled={locked}
        onPress={onOpenSubtitles}
        help={HELP.playerSubtitles}
        accessibilityRole="button"
        accessibilityLabel="Subtitles"
        className={`${BUTTON_BASE} size-10`}
      >
        <Icon as={Subtitles} size={20} className="text-white" />
      </HelpTouchable>
      {onOpenReels && (
        <HelpTouchable
          disabled={locked}
          onPress={() => {
            onOpenReels();
            onControlsInteract();
          }}
          help={HELP.playerReels}
          accessibilityRole="button"
          accessibilityLabel="Reels view"
          className={`${BUTTON_BASE} size-10`}
        >
          <Icon as={Clapperboard} size={18} className="text-white" />
        </HelpTouchable>
      )}
    </>
  );
};
