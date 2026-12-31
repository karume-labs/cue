import {
  Cast,
  Gauge,
  Hand,
  ListVideo,
  PictureInPicture2,
} from "lucide-react-native";
import { Platform, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { BUTTON_BASE } from "@/features/player/components/player-controls-styles";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";
import { PRIMARY } from "@/lib/colors";

interface PlayerTopBarPrimaryButtonsProps {
  controls: PlayerControlsProps;
}

export const PlayerTopBarPrimaryButtons: React.FC<
  PlayerTopBarPrimaryButtonsProps
> = ({ controls }) => {
  const {
    showCast,
    onOpenCast,
    onPip,
    ended,
    rate,
    onCycleRate,
    onOpenEpisodes,
    onToggleLock,
    locked = false,
    onControlsInteract,
  } = controls;

  return (
    <>
      {showCast && (
        // The device list is the app's own sheet, so the icon is the app's
        // own too: one face for every button in this bar.
        <HelpTouchable
          disabled={locked}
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
          disabled={locked}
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
          disabled={locked}
          onPress={onCycleRate}
          help={HELP.playerSpeed(rate)}
          accessibilityRole="button"
          accessibilityLabel={`Playback speed ${rate} times`}
          className={`${BUTTON_BASE} h-10 px-3 flex-row gap-1.5`}
        >
          <Text className="text-white font-semibold text-[13px] leading-[18px]">
            {rate}x
          </Text>
          <Icon as={Gauge} size={16} className="text-white" />
        </HelpTouchable>
      )}
      {onOpenEpisodes && !ended && (
        <HelpTouchable
          disabled={locked}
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
    </>
  );
};
