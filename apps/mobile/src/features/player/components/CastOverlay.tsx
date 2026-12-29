import Slider from "@react-native-community/slider";
import { Cast, Square, Volume2, VolumeX } from "lucide-react-native";
import type React from "react";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { FOREGROUND, PRIMARY, withAlpha } from "@/lib/colors";

export interface CastOverlayProps {
  deviceName: string;
  volume: number;
  onVolumeChange: (volume: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  activeSubtitleLabel: string | null;
  onStopCast: () => void;
}

export const CastOverlay: React.FC<CastOverlayProps> = ({
  deviceName,
  volume,
  onVolumeChange,
  muted,
  onToggleMute,
  activeSubtitleLabel,
  onStopCast,
}) => {
  return (
    <View className="absolute top-24 left-4 right-4 z-20 bg-black/70 rounded-md border border-white/10 px-4 py-3">
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2 flex-1">
          <Icon as={Cast} size={16} className="text-primary" />
          <Text
            className="text-white font-semibold text-[15px] leading-[22px]"
            numberOfLines={1}
          >
            Casting to {deviceName}
          </Text>
        </View>
        <HelpTouchable
          onPress={onStopCast}
          help={HELP.castStop}
          accessibilityRole="button"
          accessibilityLabel="Stop casting"
          className="flex-row items-center gap-1.5 border border-primary/20 bg-primary/20 px-3 py-1.5 rounded-md"
        >
          <Text className="text-primary font-bold text-[13px] leading-[18px]">
            Stop
          </Text>
          <Icon as={Square} size={12} className="text-primary fill-primary" />
        </HelpTouchable>
      </View>

      {/* Volume slider */}
      <View className="flex-row items-center gap-3">
        <HelpTouchable
          onPress={onToggleMute}
          help={HELP.castMute(muted)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={muted ? "Unmute cast volume" : "Mute cast volume"}
        >
          <Icon
            as={muted ? VolumeX : Volume2}
            size={14}
            className={muted ? "text-red-400" : "text-white/50"}
          />
        </HelpTouchable>
        <Slider
          style={{ flex: 1, height: 24 }}
          minimumValue={0}
          maximumValue={1}
          value={volume}
          onSlidingComplete={onVolumeChange}
          minimumTrackTintColor={PRIMARY}
          maximumTrackTintColor={withAlpha(FOREGROUND, 0.2)}
          thumbTintColor={PRIMARY}
        />
        <Text className="text-white/50 text-[13px] leading-[18px] w-8 text-right">
          {Math.round(volume * 100)}
        </Text>
      </View>

      {/* Active subtitle indicator */}
      {activeSubtitleLabel && (
        <View className="flex-row items-center gap-2 mt-2 pt-2 border-t border-white/10">
          <Text className="text-white/40 text-[13px] leading-[18px]">Subs</Text>
          <Text
            className="text-primary text-[13px] leading-[18px] font-medium"
            numberOfLines={1}
          >
            {activeSubtitleLabel}
          </Text>
        </View>
      )}
    </View>
  );
};
