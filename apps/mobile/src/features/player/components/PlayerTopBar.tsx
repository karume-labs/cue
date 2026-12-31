import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { PlayerTopBarPrimaryButtons } from "@/features/player/components/PlayerTopBarPrimaryButtons";
import { PlayerTopBarSideButtons } from "@/features/player/components/PlayerTopBarSideButtons";
import { BUTTON_BASE } from "@/features/player/components/player-controls-styles";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";

interface PlayerTopBarProps {
  controls: PlayerControlsProps;
  showControls: boolean;
}

export const PlayerTopBar: React.FC<PlayerTopBarProps> = ({
  controls,
  showControls,
}) => {
  const insets = useSafeAreaInsets();

  return (
    // Top Bar. It stays tappable while it is faded out, except the back
    // button, so a check can press a top-row button in one tap and nobody
    // leaves the player by accident.
    <View
      className="flex-row items-center justify-between px-6 py-4 bg-black/30"
      style={{ paddingTop: Math.max(insets.top, 16) }}
      pointerEvents="box-none"
    >
      <View pointerEvents={showControls ? "auto" : "none"}>
        <HelpTouchable
          onPress={controls.onBack}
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
        {controls.title}
      </Text>
      <View
        className="flex-row items-center gap-3"
        pointerEvents={showControls || controls.locked ? "auto" : "none"}
      >
        <PlayerTopBarPrimaryButtons controls={controls} />
        <PlayerTopBarSideButtons controls={controls} />
      </View>
    </View>
  );
};
