import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { BUTTON_BASE } from "@/features/player/components/player-controls-styles";
import type { PlayerControlsProps } from "@/features/player/components/player-controls-types";
import type { usePlayerScrubState } from "@/features/player/hooks/use-player-scrub-state";
import { toast } from "@/features/shared/store/toast-store";
import { formatTime } from "@/lib/format";

interface PlayerTimeRowProps {
  controls: PlayerControlsProps;
  scrub: ReturnType<typeof usePlayerScrubState>;
  showRemaining: boolean;
  onToggleShowRemaining: () => void;
}

export const PlayerTimeRow: React.FC<PlayerTimeRowProps> = ({
  controls,
  scrub,
  showRemaining,
  onToggleShowRemaining,
}) => {
  const { duration } = controls;
  const {
    previewTime,
    prevClipTarget,
    nextClipTarget,
    jumpToMark,
    clipDisabledNote,
    marks,
  } = scrub;

  return (
    <View className="flex-row items-center justify-between mb-2 px-1">
      <Text className="text-white font-medium text-[15px] leading-[22px]">
        {formatTime(previewTime)}
      </Text>
      {/* Previous and next clip: always shown, disabled with a note when the episode has no clip there. */}
      <View className="flex-row items-center gap-2">
        <HelpTouchable
          onPress={() => {
            if (prevClipTarget == null) {
              toast(clipDisabledNote("prev", marks), "info");
              return;
            }
            jumpToMark("prev");
          }}
          help={HELP.playerPrevClip}
          accessibilityRole="button"
          accessibilityLabel="Previous clip"
          accessibilityState={{ disabled: prevClipTarget == null }}
          activeOpacity={prevClipTarget == null ? 1 : 0.7}
          className={`${BUTTON_BASE} size-8 ${prevClipTarget == null ? "opacity-40" : ""}`}
        >
          <Icon as={ChevronLeft} size={16} className="text-white" />
        </HelpTouchable>
        <HelpTouchable
          onPress={() => {
            if (nextClipTarget == null) {
              toast(clipDisabledNote("next", marks), "info");
              return;
            }
            jumpToMark("next");
          }}
          help={HELP.playerNextClip}
          accessibilityRole="button"
          accessibilityLabel="Next clip"
          accessibilityState={{ disabled: nextClipTarget == null }}
          activeOpacity={nextClipTarget == null ? 1 : 0.7}
          className={`${BUTTON_BASE} size-8 ${nextClipTarget == null ? "opacity-40" : ""}`}
        >
          <Icon as={ChevronRight} size={16} className="text-white" />
        </HelpTouchable>
      </View>
      <HelpTouchable
        onPress={onToggleShowRemaining}
        help={HELP.playerTime(showRemaining)}
        accessibilityRole="button"
        accessibilityLabel={
          showRemaining ? "Show total time" : "Show time left"
        }
        activeOpacity={0.7}
      >
        <Text className="text-white/60 font-medium text-[15px] leading-[22px]">
          {showRemaining
            ? `-${formatTime(Math.max(0, duration - previewTime))}`
            : formatTime(duration)}
        </Text>
      </HelpTouchable>
    </View>
  );
};
