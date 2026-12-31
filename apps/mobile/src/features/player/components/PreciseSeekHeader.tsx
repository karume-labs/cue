import { ChevronLeft, ChevronRight, Play, X } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { BUTTON_BASE } from "@/features/player/components/player-controls-styles";
import type { usePreciseSeek } from "@/features/player/hooks/use-precise-seek";
import { formatTime } from "@/lib/format";

interface PreciseSeekHeaderProps {
  precise: ReturnType<typeof usePreciseSeek>;
  onStep: (deltaSeconds: number) => void;
}

// Time readout and the buttons that replace the pull gesture: step back or
// forward one second (the arrow-key alternative), play, or close the strip.
export const PreciseSeekHeader: React.FC<PreciseSeekHeaderProps> = ({
  precise,
  onStep,
}) => (
  <View className="flex-row items-center justify-between px-4 pb-1">
    <Text
      className="text-white text-[13px] leading-[18px] font-bold"
      accessibilityLiveRegion="polite"
    >
      {formatTime(precise.selectedTime)}
    </Text>
    <View className="flex-row items-center" style={{ gap: 8 }}>
      <HelpTouchable
        onPress={() => onStep(-precise.stepSeconds)}
        help={HELP.preciseEarlier}
        accessibilityRole="button"
        accessibilityLabel="Back one second"
        className={`${BUTTON_BASE} size-8`}
      >
        <Icon as={ChevronLeft} size={16} className="text-white" />
      </HelpTouchable>
      <HelpTouchable
        onPress={() => onStep(precise.stepSeconds)}
        help={HELP.preciseLater}
        accessibilityRole="button"
        accessibilityLabel="Forward one second"
        className={`${BUTTON_BASE} size-8`}
      >
        <Icon as={ChevronRight} size={16} className="text-white" />
      </HelpTouchable>
      <HelpTouchable
        onPress={precise.playFromSelected}
        help={HELP.precisePlay}
        accessibilityRole="button"
        accessibilityLabel="Play from selected time"
        className="h-8 flex-row items-center rounded-md bg-primary px-3"
        style={{ gap: 5 }}
      >
        <Icon
          as={Play}
          size={13}
          className="text-primary-foreground fill-primary-foreground"
        />
        <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
          Play
        </Text>
      </HelpTouchable>
      <HelpTouchable
        onPress={precise.close}
        help={HELP.preciseClose}
        accessibilityRole="button"
        accessibilityLabel="Close precise seek"
        className={`${BUTTON_BASE} size-8`}
      >
        <Icon as={X} size={16} className="text-white" />
      </HelpTouchable>
    </View>
  </View>
);
